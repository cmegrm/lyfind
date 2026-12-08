"""Compile the canonical schema into native InnoDB DDL (no persistent SQLite).

SQLite is used only in memory to inspect the checked-in schema's metadata.
Foreign keys, checks, partial uniqueness, and workflow triggers are preserved.
"""
import re
import sqlite3
from pathlib import Path
from functools import lru_cache

from lyfind.mysql_database import SCHEMA_VERSION, TABLES, sql_for_mysql


@lru_cache(maxsize=1)
def metadata():
    source = Path(__file__).with_name('schema.sql').read_text()
    conn = sqlite3.connect(':memory:')
    conn.executescript(source)
    result = {}
    for table in TABLES:
        result[table] = dict(
            columns=conn.execute(f'PRAGMA table_xinfo({table})').fetchall(),
            foreign=conn.execute(f'PRAGMA foreign_key_list({table})').fetchall(),
            sql=conn.execute('SELECT sql FROM sqlite_master WHERE name=?', (table,)).fetchone()[0],
            indexes=[(row[1], row[2], row[4], conn.execute(f'PRAGMA index_info("{row[1]}")').fetchall())
                     for row in conn.execute(f'PRAGMA index_list({table})')],
        )
    conn.close()
    return result


def foreign_keys():
    for table, info in metadata().items():
        for row in info['foreign']:
            yield table, row[3], row[2], row[4], row[6]


def checks(sql):
    # Split balanced expressions while ignoring SQL string literals.
    for match in re.finditer(r'\bCHECK\s*\(', sql, re.I):
        start, depth, quoted = match.end(), 1, False
        index = start
        while index < len(sql):
            char = sql[index]
            if char == "'":
                if quoted and index + 1 < len(sql) and sql[index + 1] == "'":
                    index += 2
                    continue
                quoted = not quoted
            if not quoted:
                depth += (char == '(') - (char == ')')
                if depth == 0:
                    yield re.sub(r'\blength\(', 'CHAR_LENGTH(', sql[start:index], flags=re.I)
                    break
            index += 1


def table_ddl(table, prefix):
    info = metadata()[table]
    indexed = {col[2] for _, _, partial, cols in info['indexes'] if not partial for col in cols}
    parts, primary, generated_parts = [], [], []
    for _, name, kind, required, default, pk, generated in info['columns']:
        if generated:
            generated_parts.append("`name` VARCHAR(512) GENERATED ALWAYS AS (TRIM(CONCAT(TRIM(first_name),' ',"
                         "IF(TRIM(middle_name)!='',CONCAT(TRIM(middle_name),' '),''),TRIM(last_name),"
                         "IF(TRIM(suffix)!='',CONCAT(' ',TRIM(suffix)),'')))) VIRTUAL")
            continue
        column = '`' + name + '` '
        if kind == 'INTEGER':
            column += 'BIGINT'
        elif kind == 'REAL':
            column += 'DOUBLE'
        elif name in indexed or pk or name in {'status', 'role', 'level', 'judgment', 'purpose', 'method'}:
            column += 'VARCHAR(255)'
            if name in {'email', 'guest_email'}:
                column += ' COLLATE utf8mb4_unicode_ci'
        else:
            column += 'LONGTEXT'
        if name == 'id' and pk:
            column += ' NOT NULL AUTO_INCREMENT'
        elif required or pk:
            column += ' NOT NULL'
        if default is not None:
            if 'strftime' in default:
                default = "DATE_FORMAT(UTC_TIMESTAMP(),'%Y-%m-%dT%H:%i:%SZ')"
            column += ' DEFAULT (' + default + ')'
        parts.append(column)
        if pk:
            primary.append((pk, name))
    parts.extend(generated_parts)
    if primary:
        parts.append('PRIMARY KEY (' + ','.join('`' + name + '`' for _, name in sorted(primary)) + ')')
    for i, expression in enumerate(checks(info['sql'])):
        parts.append(f'CONSTRAINT `{prefix}{table}_check_{i}` CHECK ({expression})')
    for i, (_, unique, partial, columns) in enumerate(info['indexes']):
        if partial or [col[2] for col in columns] == [name for _, name in sorted(primary)]:
            continue
        parts.append(('UNIQUE ' if unique else '') + f'KEY `index_{i}` (' + ','.join('`' + col[2] + '`' for col in columns) + ')')
    if table == 'claims':
        for name, condition in (
            ('active_item', "status IN ('step1_pending','information_required','step2_pending','verified','approved')"),
            ('released_item', "status='released'"),
        ):
            parts.append(f'`{name}` BIGINT GENERATED ALWAYS AS (IF({condition},item_id,NULL)) VIRTUAL')
            parts.append(f'UNIQUE KEY `{name}` (`{name}`)')
    if table == 'claim_information':
        parts.extend(['`open_claim` BIGINT GENERATED ALWAYS AS (IF(response IS NULL,claim_id,NULL)) VIRTUAL',
                      'UNIQUE KEY `open_claim` (`open_claim`)'])
    return f'CREATE TABLE IF NOT EXISTS `{prefix}{table}` (\n' + ',\n'.join(parts) + '\n) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin'


def trigger_definitions(prefix):
    source = Path(__file__).with_name('schema.sql').read_text()
    for match in re.finditer(r'CREATE TRIGGER IF NOT EXISTS (\w+) BEFORE (UPDATE(?: OF \w+)?|DELETE) ON (\w+)\s*(.*?)\s*BEGIN SELECT RAISE\(ABORT,\s*\x27([^\x27]+)\x27\); END;', source, re.S):
        name, event, table, condition, message = match.groups()
        event = event.split(' OF ')[0]
        condition = re.sub(r'^WHEN\s+', '', condition.strip()) or 'TRUE'
        yield prefix + name, (f"CREATE TRIGGER `{prefix}{name}`\n"
                              f"BEFORE {event} ON `{prefix}{table}`\n"
                              f"FOR EACH ROW\nBEGIN\n  IF {condition} THEN\n"
                              f"    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='{message}';\n"
                              f"  END IF;\nEND")


def view_definitions(prefix):
    """Translate canonical read-only SQL views into prefixed MySQL 8.4 views."""
    source = Path(__file__).with_name('schema.sql').read_text()
    for match in re.finditer(r'CREATE VIEW IF NOT EXISTS (\w+) AS\s*(.*?);', source, re.S):
        name, body = match.groups()
        translated = sql_for_mysql(' '.join(body.split()), prefix)
        yield prefix + name, f"CREATE OR REPLACE VIEW `{prefix}{name}` AS\n{translated}"


def export_mysql_ddl(prefix='lyfind_'):
    """Render a standalone MySQL 8.4 InnoDB DDL script matching the live database."""
    lines = [
        "-- LyFind CSA Lost & Found Management System",
        "-- MySQL 8.4 InnoDB DDL generated from lyfind/schema.sql via lyfind/mysql_schema.py",
        "",
    ]
    for table in TABLES:
        lines.append(table_ddl(table, prefix) + ";")
        lines.append("")
    lines.append("-- Foreign Key Constraints")
    for table, column, parent, key, on_delete in foreign_keys():
        constraint = f"{prefix}{table}_{column}_fk"
        clause = f" ON DELETE CASCADE" if on_delete == "CASCADE" else ""
        lines.append(
            f"ALTER TABLE `{prefix}{table}` ADD CONSTRAINT `{constraint}` "
            f"FOREIGN KEY (`{column}`) REFERENCES `{prefix}{parent}` (`{key}`){clause};"
        )
    lines.append("")
    lines.append("-- Workflow & Audit Integrity Triggers")
    lines.append("DELIMITER //")
    for _, definition in trigger_definitions(prefix):
        lines.append(definition + " //")
    lines.append("DELIMITER ;")
    lines.append("")
    lines.append("-- Operational Read-Only Views")
    for _, definition in view_definitions(prefix):
        lines.append(definition + ";")
        lines.append("")
    return "\n".join(lines).rstrip() + "\n"


def initialize_schema(conn, prefix):
    conn._raw_execute(f'CREATE TABLE IF NOT EXISTS `{prefix}schema_version` (id INT PRIMARY KEY,version INT NOT NULL) ENGINE=InnoDB')
    version = conn._raw_execute(f'SELECT version FROM `{prefix}schema_version` WHERE id=1').fetchone()
    if version:
        if version[0] != SCHEMA_VERSION:
            raise RuntimeError('Unsupported MySQL schema version; do not start with a different version of LyFind.')
        installed = {row[0] for row in conn._raw_execute('SELECT TRIGGER_NAME FROM information_schema.TRIGGERS WHERE TRIGGER_SCHEMA=DATABASE()')}
        if any(name not in installed for name, _ in trigger_definitions(prefix)):
            raise RuntimeError('MySQL safeguards are missing. Restore the administrator-installed triggers before starting LyFind.')
        for _, definition in view_definitions(prefix):
            conn._raw_execute(definition)
        return
    # DDL implicitly commits in MySQL. Each step can safely resume after failure;
    # the schema version is written only after every constraint is installed.
    for table in TABLES:
        conn._raw_execute(table_ddl(table, prefix))
    for table, column, parent, key, on_delete in foreign_keys():
        constraint = f'{prefix}{table}_{column}_fk'
        exists = conn._raw_execute('SELECT 1 FROM information_schema.TABLE_CONSTRAINTS WHERE CONSTRAINT_SCHEMA=DATABASE() AND CONSTRAINT_NAME=%s', (constraint,)).fetchone()
        if not exists:
            conn._raw_execute(f'ALTER TABLE `{prefix}{table}` ADD CONSTRAINT `{constraint}` FOREIGN KEY (`{column}`) REFERENCES `{prefix}{parent}` (`{key}`)' + (' ON DELETE CASCADE' if on_delete == 'CASCADE' else ''))
    for name, definition in trigger_definitions(prefix):
        exists = conn._raw_execute('SELECT 1 FROM information_schema.TRIGGERS WHERE TRIGGER_SCHEMA=DATABASE() AND TRIGGER_NAME=%s', (name,)).fetchone()
        if not exists:
            conn._raw_execute(definition)
    for _, definition in view_definitions(prefix):
        conn._raw_execute(definition)
    conn._raw_execute(f'CREATE TABLE IF NOT EXISTS `{prefix}migration` (source VARCHAR(255) PRIMARY KEY,completed_at VARCHAR(32) NOT NULL,summary LONGTEXT NOT NULL) ENGINE=InnoDB')
    conn._raw_execute(f'INSERT INTO `{prefix}schema_version` VALUES(1,%s)', (SCHEMA_VERSION,))
