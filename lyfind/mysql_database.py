"""MySQL 8.4 storage with the same transaction/row contract as SQLite storage.

Application tables are namespaced so a pre-existing database can be migrated
without renaming, truncating, or changing its original tables.
"""
import hashlib
import json
import re
import shutil
import sqlite3
from collections import deque
from datetime import datetime
from pathlib import Path

SCHEMA_VERSION = 1
TABLES = tuple(re.findall(r'CREATE TABLE IF NOT EXISTS (\w+)', Path(__file__).with_name('schema.sql').read_text()))
VIEWS = tuple(re.findall(r'CREATE VIEW IF NOT EXISTS (\w+)', Path(__file__).with_name('schema.sql').read_text()))
TOKEN = re.compile(r"'(?:''|[^'])*'|\"(?:\"\"|[^\"])*\"|\b[A-Za-z_][A-Za-z_0-9]*\b|\?")


class Row(dict):
    def __getitem__(self, key):
        return tuple(self.values())[key] if isinstance(key, (int, slice)) else super().__getitem__(key)

    def __iter__(self):
        return iter(self.values())


class Result:
    def __init__(self, rows=(), rowcount=0, lastrowid=None):
        self.rows = deque(rows)
        self.rowcount, self.lastrowid = rowcount, lastrowid

    def fetchone(self):
        return self.rows.popleft() if self.rows else None

    def fetchall(self):
        rows = list(self.rows)
        self.rows.clear()
        return rows

    def __iter__(self):
        while self.rows:
            yield self.rows.popleft()


def sql_for_mysql(sql, prefix):
    """Translate the small SQL dialect used by the application, never values."""
    sql = sql.replace("strftime('%Y-%m-%dT%H:%M:%SZ','now','-1 day')",
                      "DATE_FORMAT(UTC_TIMESTAMP() - INTERVAL 1 DAY,'%Y-%m-%dT%H:%i:%SZ')")
    sql = sql.replace("julianday('now')-julianday(received_at)",
                      "TIMESTAMPDIFF(SECOND,STR_TO_DATE(received_at,'%Y-%m-%dT%H:%i:%SZ'),UTC_TIMESTAMP())/86400")
    # This upsert intentionally reports zero affected rows for an identical vote.
    conditional = 'ON CONFLICT(report_id,item_id,reviewer_id)' in sql
    if conditional:
        sql = sql[:sql.index('WHERE match_feedback.judgment')]
        condition = ' OR '.join(f'NOT (`{field}` <=> VALUES(`{field}`))' for field in
                                ('judgment', 'score', 'scoring_version', 'method', 'model'))
        sql = sql.replace('created_at=excluded.created_at', f'created_at=IF({condition},VALUES(created_at),created_at)')
        # Evaluate timestamp before updating the compared values.
        start = sql.index('DO UPDATE SET') + len('DO UPDATE SET')
        assignments = sql[start:].strip().rstrip(',')
        parts = assignments.split(', created_at=')
        if len(parts) == 2:
            sql = sql[:start] + ' created_at=' + parts[1] + ', ' + parts[0]
    sql = re.sub(r'ON CONFLICT\([^)]*\) DO UPDATE SET', 'ON DUPLICATE KEY UPDATE', sql, flags=re.I)
    sql = re.sub(r'\bexcluded\.(\w+)', r'VALUES(\1)', sql)
    sql = re.sub(r'\bINSERT OR IGNORE\b', 'INSERT IGNORE', sql, flags=re.I)
    # Only used for the isolated rate-limit row; never for an account/parent row.
    sql = re.sub(r'\bINSERT OR REPLACE\b', 'REPLACE', sql, flags=re.I)
    def token(match):
        value = match.group()
        if value == '?':
            return '%s'
        # Result aliases are API field names, even when named after a table.
        if (value.lower() in TABLES or value.lower() in VIEWS) and not re.search(r'\bAS\s*$', sql[:match.start()], flags=re.I):
            return '`' + prefix + value.lower() + '`'
        return value
    return TOKEN.sub(token, sql)


class MySQLConnection:
    def __init__(self, database):
        import mysql.connector
        self.database = database
        self.raw = mysql.connector.connect(**database.settings, autocommit=False,
                                           connection_timeout=15, charset='utf8mb4',
                                           time_zone='+00:00')
        self.locked = False
        self._raw_execute('SET SESSION TRANSACTION ISOLATION LEVEL READ COMMITTED')

    def _raw_execute(self, sql, params=()):
        import mysql.connector
        cursor = self.raw.cursor(buffered=True)
        try:
            cursor.execute(sql, tuple(params) if params else None)
            rows = []
            if cursor.with_rows:
                names = cursor.column_names
                rows = [Row(zip(names, values)) for values in cursor.fetchall()]
            return Result(rows, cursor.rowcount, cursor.lastrowid)
        except mysql.connector.Error as error:
            if error.errno in {1062, 1048, 1451, 1452, 1644, 3819, 1406}:
                raise sqlite3.IntegrityError(str(error)) from error
            if error.errno in {1205, 1213}:
                raise sqlite3.OperationalError('database is locked') from error
            raise sqlite3.OperationalError(str(error)) from error
        finally:
            cursor.close()

    def execute(self, sql, params=()):
        if sql.strip().upper() in {'BEGIN', 'BEGIN IMMEDIATE'}:
            if self.raw.in_transaction:
                raise sqlite3.OperationalError('A transaction is already open')
            result = self._raw_execute('SELECT GET_LOCK(%s,15)', (self.database.lock_name,)).fetchone()
            if not result or result[0] != 1:
                raise sqlite3.OperationalError('database is locked')
            self.locked = True
            self.raw.start_transaction()
            return Result()
        pragma = re.fullmatch(r'\s*PRAGMA table_info\((\w+)\)\s*;?', sql, flags=re.I)
        if pragma:
            name = pragma[1]
            if name not in TABLES:
                raise ValueError('Unknown application table')
            columns = self._raw_execute('SHOW COLUMNS FROM `' + self.database.prefix + name + '`')
            return Result([Row(cid=i, name=row['Field'], type=row['Type'], notnull=row['Null'] == 'NO',
                               dflt_value=row['Default'], pk=row['Key'] == 'PRI') for i, row in enumerate(columns)])
        return self._raw_execute(sql_for_mysql(sql, self.database.prefix), params)

    def executemany(self, sql, parameters):
        count = 0
        last = None
        for params in parameters:
            result = self.execute(sql, params)
            count += result.rowcount
            last = result.lastrowid
        return Result(rowcount=count, lastrowid=last)

    def _unlock(self):
        if self.locked:
            self._raw_execute('SELECT RELEASE_LOCK(%s)', (self.database.lock_name,))
            self.locked = False

    def commit(self):
        self.raw.commit()
        self._unlock()

    def rollback(self):
        self.raw.rollback()
        self._unlock()

    def close(self):
        try:
            if self.raw.in_transaction:
                self.raw.rollback()
            self._unlock()
        finally:
            self.raw.close()

    def __enter__(self):
        return self

    def __exit__(self, kind, error, traceback):
        try:
            self.rollback() if kind else self.commit()
        finally:
            self.close()


class MySQLDatabase:
    backend = 'mysql'

    def __init__(self, settings, prefix='lyfind_'):
        if not re.fullmatch(r'[a-z][a-z0-9_]{0,25}_', prefix):
            raise ValueError('Invalid MySQL table prefix')
        allowed = {'host', 'port', 'database', 'user', 'password'}
        if set(settings) != allowed:
            raise ValueError('MySQL settings must include host, port, database, user, and password')
        self.settings = dict(settings)
        self.prefix = prefix
        self.lock_name = 'lyfind:' + hashlib.sha256((settings['database'] + prefix).encode()).hexdigest()[:48]

    @classmethod
    def from_file(cls, path, **kwargs):
        return cls(json.loads(Path(path).read_text()), **kwargs)

    def connect(self):
        return MySQLConnection(self)

    def initialize(self):
        """Create only namespaced application tables; original tables remain untouched."""
        from lyfind.mysql_schema import initialize_schema
        with self.connect() as conn:
            initialize_schema(conn, self.prefix)

    def check(self):
        from lyfind.mysql_schema import foreign_keys, metadata
        problems = []
        with self.connect() as conn:
            columns = conn._raw_execute(
                'SELECT TABLE_NAME,COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE()'
            ).fetchall()
            present = {}
            for table, column in columns:
                present.setdefault(table, set()).add(column)
            for table, info in metadata().items():
                missing = {row[1] for row in info['columns']} - present.get(self.prefix + table, set())
                if missing:
                    problems.append(table + ': missing columns ' + ', '.join(sorted(missing)))
            if not {'id', 'version'} <= present.get(self.prefix + 'schema_version', set()):
                problems.append('The MySQL schema version marker is missing or incomplete.')
            if problems:
                return dict(ok=False, problems=problems, schema_version=None, backend='mysql')
            for table, column, parent, key, _ in foreign_keys():
                row = conn.execute(f'SELECT COUNT(*) FROM {table} c LEFT JOIN {parent} p ON c.`{column}`=p.`{key}` WHERE c.`{column}` IS NOT NULL AND p.`{key}` IS NULL').fetchone()
                if row[0]:
                    problems.append(f'{table}.{column}: {row[0]} invalid references')
            version = conn._raw_execute('SELECT version FROM `' + self.prefix + 'schema_version` WHERE id=1').fetchone()[0]
            if version != SCHEMA_VERSION:
                problems.append('The installed MySQL schema version does not match this application.')
        return dict(ok=not problems, problems=problems, schema_version=version, backend='mysql')

    def backup(self, upload_dir, backups_dir, stamp=None):
        """Portable, consistent data snapshot without putting credentials in backups."""
        target = Path(backups_dir) / (stamp or datetime.now().strftime('%Y%m%d-%H%M%S-%f'))
        target.mkdir(parents=True, mode=0o700)
        with self.connect() as conn:
            conn._raw_execute('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ')
            conn.raw.start_transaction(consistent_snapshot=True)
            data = {table: [dict(row) for row in conn.execute('SELECT * FROM ' + table)] for table in TABLES}
        output = target / 'mysql-data.json'
        output.touch(mode=0o600)
        if upload_dir and Path(upload_dir).is_dir():
            shutil.copytree(upload_dir, target / 'uploads')
        from .recovery import file_manifest
        manifest = file_manifest(target / 'uploads') if (target / 'uploads').is_dir() else {}
        output.write_text(json.dumps(dict(backend='mysql', schema_version=SCHEMA_VERSION,
                                         tables=data, upload_manifest=manifest), ensure_ascii=False))
        return target
