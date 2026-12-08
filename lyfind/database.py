"""SQLite storage: WAL mode, a busy timeout, idempotent migrations and integrity checks."""
import shutil
import sqlite3
from datetime import datetime
from pathlib import Path

from lyfind.migrations import SchemaMigrator

SCHEMA_VERSION = 14
SCHEMA = Path(__file__).with_name("schema.sql")


class Connection(sqlite3.Connection):
    """The application context owns and closes its connection on every platform."""
    def __exit__(self, exc_type, exc_value, traceback):
        try:
            return super().__exit__(exc_type, exc_value, traceback)
        finally:
            self.close()


class Database:
    def __init__(self, path):
        self.path = str(path)
        if self.path != ":memory:":
            Path(self.path).parent.mkdir(parents=True, exist_ok=True)

    def connect(self):
        conn = sqlite3.connect(self.path, timeout=15, factory=Connection)
        try:
            conn.row_factory = sqlite3.Row
            conn.execute("PRAGMA busy_timeout = 15000")
            conn.execute("PRAGMA foreign_keys = ON")
            if self.path != ":memory:":
                # WAL lets readers and one writer work together, so requests do not queue behind each other.
                conn.execute("PRAGMA journal_mode = WAL")
                conn.execute("PRAGMA synchronous = NORMAL")
        except sqlite3.Error:
            conn.close()
            raise
        return conn

    def initialize(self):
        """Create or upgrade in one transaction; never clear existing records."""
        with self.connect() as conn:
            version = conn.execute("PRAGMA user_version").fetchone()[0]
            if version > SCHEMA_VERSION:
                raise ValueError("This database needs a newer version of LyFind.")
            legacy_answers = "answers" in SchemaMigrator(conn).columns("claims")
            legacy_name = any(row["name"] == "name" and row["hidden"] == 0
                              for row in conn.execute("PRAGMA table_xinfo(users)"))
            claims_sql = conn.execute("SELECT sql FROM sqlite_schema WHERE name='claims'").fetchone()
            rebuild_claims = bool(claims_sql and "'information_required'" not in claims_sql[0])
            users_sql = conn.execute("SELECT sql FROM sqlite_schema WHERE name='users'").fetchone()
            rebuild_users = bool(users_sql and "'staff'" not in users_sql[0])
        if legacy_answers or legacy_name or rebuild_claims or rebuild_users:
            if sqlite3.sqlite_version_info < (3, 35, 0):
                raise RuntimeError("Upgrading LyFind requires SQLite 3.35 or newer.")
            # Uploads are not altered by this migration. Preserve the old DB first.
            self.backup(None, Path(self.path).parent / "backups" / "schema_migrations")
        with self.connect() as conn:
            schema = SCHEMA.read_text(encoding="utf-8")
            if rebuild_claims or rebuild_users:
                # Preserve child rows while replacing parent CHECK constraints.
                conn.execute("PRAGMA foreign_keys = OFF")
                for row in conn.execute("SELECT name FROM sqlite_schema WHERE type='view'").fetchall():
                    conn.execute(f'DROP VIEW IF EXISTS "{row[0]}"')
            core_schema, _, view_schema = schema.partition("CREATE VIEW IF NOT EXISTS")
            conn.executescript("BEGIN IMMEDIATE;\n" + core_schema)
            migrator = SchemaMigrator(conn)
            migrator.upgrade()
            if rebuild_users:
                migrator.rebuild_users(schema)
            if rebuild_claims:
                migrator.rebuild_claim_states(schema)
            if view_schema:
                conn.executescript("CREATE VIEW IF NOT EXISTS" + view_schema)
            if (rebuild_claims or rebuild_users) and conn.execute("PRAGMA foreign_key_check").fetchone():
                raise sqlite3.IntegrityError("The schema upgrade would leave an invalid reference.")
            conn.execute(f"PRAGMA user_version = {SCHEMA_VERSION}")
            conn.commit()

    def check(self):
        """Run SQLite's own integrity and foreign-key checks. Returns {'ok': bool, 'problems': [...]}."""
        problems = []
        with self.connect() as conn:
            for row in conn.execute("PRAGMA integrity_check"):
                if row[0] != "ok":
                    problems.append("integrity: " + str(row[0]))
            for row in conn.execute("PRAGMA foreign_key_check"):
                problems.append(f"foreign key: {row[0]} row {row[1]} points to a missing {row[2]}")
            version = conn.execute("PRAGMA user_version").fetchone()[0]
        return {"ok": not problems, "problems": problems, "schema_version": version}

    def backup(self, upload_dir, backups_dir, stamp=None):
        """Copy a consistent snapshot of the database and the upload folder into backups_dir/<timestamp>/."""
        stamp = stamp or datetime.now().strftime("%Y%m%d-%H%M%S")
        target = Path(backups_dir) / stamp
        n = 1
        while target.exists():  # never overwrite an earlier backup
            n += 1
            target = Path(backups_dir) / f"{stamp}-{n}"
        target.mkdir(parents=True, mode=0o700)
        source = sqlite3.connect(self.path, timeout=15)
        try:
            destination = sqlite3.connect(str(target / Path(self.path).name))
            try:
                source.backup(destination)  # safe while the server is running
            finally:
                destination.close()
        finally:
            source.close()
        if upload_dir and Path(upload_dir).is_dir():
            shutil.copytree(upload_dir, target / "uploads")
        return target
