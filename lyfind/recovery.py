"""Restore MySQL snapshots only into an isolated, empty recovery namespace."""
import hashlib
import json
import shutil
from pathlib import Path

from .mysql_database import SCHEMA_VERSION, TABLES
from .mysql_schema import foreign_keys


def file_manifest(folder):
    root = Path(folder)
    return {p.relative_to(root).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest()
            for p in sorted(root.rglob('*')) if p.is_file() and not p.is_symlink()}


def restore_snapshot(database, backup, uploads):
    """Preserve source/live tables; reject populated destinations and invalid rows.

    FK checks are disabled on this one restore connection to support the cycle
    between claim evidence and uploads. Every FK is explicitly checked again
    before committing; turning checks on alone would not validate existing rows.
    """
    if not (database.prefix.startswith('lyfind_restore_') or database.prefix == 'lyfind_test_'):
        raise ValueError('Restore requires an isolated lyfind_restore_ table prefix')
    backup, uploads = Path(backup), Path(uploads)
    payload = json.loads((backup / 'mysql-data.json').read_text())
    if payload.get('backend') != 'mysql' or payload.get('schema_version') != SCHEMA_VERSION:
        raise ValueError('Unsupported snapshot format or schema version')
    rows = payload.get('tables')
    if not isinstance(rows, dict) or set(rows) != set(TABLES):
        raise ValueError('Snapshot must contain every application table exactly once')
    if any(not isinstance(v, list) or any(not isinstance(r, dict) for r in v) for v in rows.values()):
        raise ValueError('Malformed snapshot rows')
    expected = payload.get('upload_manifest')
    actual = file_manifest(backup / 'uploads') if (backup / 'uploads').is_dir() else {}
    if expected is not None and expected != actual:
        raise ValueError('Backup upload checksum mismatch')
    if uploads.exists():
        raise ValueError('Choose a new, absent upload destination')
    uploads.parent.mkdir(parents=True, exist_ok=True)
    # Stage files before changing data. A failed database restore removes them.
    if (backup / 'uploads').is_dir():
        shutil.copytree(backup / 'uploads', uploads, symlinks=False)
    else:
        uploads.mkdir(mode=0o700)
    try:
        database.initialize()
        counts = {}
        with database.connect() as conn:
            conn.execute('BEGIN IMMEDIATE')
            for table in TABLES:
                if conn.execute('SELECT COUNT(*) FROM ' + table).fetchone()[0]:
                    raise ValueError('Destination application tables must be empty')
            # Validate complete row shapes before the first insert.
            columns = {}
            for table in TABLES:
                info = conn._raw_execute('SHOW COLUMNS FROM `' + database.prefix + table + '`').fetchall()
                all_names = {r['Field'] for r in info}
                columns[table] = [r['Field'] for r in info
                                  if not any(kind in r['Extra'].upper()
                                             for kind in ('VIRTUAL GENERATED', 'STORED GENERATED'))]
                for row in rows[table]:
                    if set(row) != all_names:
                        raise ValueError('Snapshot columns do not match the destination schema')
            conn._raw_execute('SET SESSION FOREIGN_KEY_CHECKS=0')
            try:
                for table in TABLES:
                    names = columns[table]
                    sql = ('INSERT INTO `' + database.prefix + table + '` (' +
                           ','.join('`' + n + '`' for n in names) + ') VALUES (' +
                           ','.join('%s' for _ in names) + ')')
                    for row in rows[table]:
                        conn._raw_execute(sql, [row[n] for n in names])
                    counts[table] = conn.execute('SELECT COUNT(*) FROM ' + table).fetchone()[0]
                    if counts[table] != len(rows[table]):
                        raise ValueError('Restored row count mismatch')
                for table, column, parent, key, _ in foreign_keys():
                    bad = conn.execute(f'SELECT COUNT(*) FROM {table} c LEFT JOIN {parent} p '
                                       f'ON c.`{column}`=p.`{key}` WHERE c.`{column}` IS NOT NULL '
                                       f'AND p.`{key}` IS NULL').fetchone()[0]
                    if bad:
                        raise ValueError('Snapshot contains an invalid foreign key')
            finally:
                conn._raw_execute('SET SESSION FOREIGN_KEY_CHECKS=1')
        return dict(ok=True, tables=counts, files=len(actual),
                    checksum_verified=expected is not None,
                    note='Isolated recovery only; no live cutover or account activation performed')
    except Exception:
        shutil.rmtree(uploads)
        raise
