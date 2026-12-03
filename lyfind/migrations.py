"""Upgrade older SQLite files without resetting user records."""
import json

from lyfind.claim_answers import ClaimAnswers
from lyfind.users import split_display_name

# (table, column, definition). Fresh databases get these from schema.sql; older ones get them here.
NEW_COLUMNS = (
    ("matches", "score_details", "TEXT NOT NULL DEFAULT '{}'"),
    ("users", "email_verified", "INTEGER NOT NULL DEFAULT 1"),
    ("users", "student_number", "TEXT NOT NULL DEFAULT ''"),
    ("users", "phone", "TEXT NOT NULL DEFAULT ''"),
    ("users", "first_name", "TEXT NOT NULL DEFAULT ''"),
    ("users", "middle_name", "TEXT NOT NULL DEFAULT ''"),
    ("users", "last_name", "TEXT NOT NULL DEFAULT ''"),
    ("users", "suffix", "TEXT NOT NULL DEFAULT ''"),
    ("lost_reports", "flagged", "INTEGER NOT NULL DEFAULT 0"),
    ("lost_reports", "hidden", "INTEGER NOT NULL DEFAULT 0"),
    ("found_reports", "hidden", "INTEGER NOT NULL DEFAULT 0"),
    ("claims", "flagged", "INTEGER NOT NULL DEFAULT 0"),
    ("lost_reports", "time_lost", "TEXT NOT NULL DEFAULT ''"),
    ("desk_holds", "time_lost", "TEXT NOT NULL DEFAULT ''"),
    ("found_reports", "color", "TEXT NOT NULL DEFAULT ''"),
    ("found_reports", "brand", "TEXT NOT NULL DEFAULT ''"),
    ("found_reports", "time_found", "TEXT NOT NULL DEFAULT ''"),
    ("found_reports", "where_now", "TEXT NOT NULL DEFAULT 'with_me'"),
    ("found_reports", "photo_id", "INTEGER REFERENCES uploads(id)"),
)

# Safe to rerun. Speeds up matching, sessions, and the staff inbox.
NEW_INDEXES = (
    "CREATE INDEX IF NOT EXISTS lost_reports_open ON lost_reports(status, hidden)",
    "CREATE INDEX IF NOT EXISTS items_status ON items(status)",
    "CREATE INDEX IF NOT EXISTS matches_status ON matches(status, level)",
    "CREATE INDEX IF NOT EXISTS notifications_user ON notifications(user_id, created_at)",
    "CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires)",
    "CREATE INDEX IF NOT EXISTS audit_when ON audit_logs(created_at)",
)


class SchemaMigrator:
    """Apply upgrades inside the transaction owned by Database.initialize()."""

    def __init__(self, connection):
        self.connection = connection

    def columns(self, table):
        return {row["name"] for row in self.connection.execute(f"PRAGMA table_info({table})")}

    def upgrade(self):
        self.add_missing_columns()
        self.normalize_display_name()
        self.normalize_claim_answers()
        for statement in NEW_INDEXES:
            self.connection.execute(statement)

    def rebuild_users(self, schema):
        self._rebuild_table(schema, "users")

    def _rebuild_table(self, schema, table):
        conn = self.connection
        statement = schema.split(f"CREATE TABLE IF NOT EXISTS {table} (", 1)[1].split("\n);", 1)[0]
        replacement = f"{table}_upgrade"
        conn.execute(f"CREATE TABLE {replacement} (" + statement + "\n)")
        names = ",".join(f'"{row["name"]}"' for row in conn.execute(f"PRAGMA table_info({replacement})"))
        sequence = conn.execute("SELECT seq FROM sqlite_sequence WHERE name=?", (table,)).fetchone()
        conn.execute(f"INSERT INTO {replacement}({names}) SELECT {names} FROM {table}")
        conn.execute(f"DROP TABLE {table}")
        conn.execute(f"ALTER TABLE {replacement} RENAME TO {table}")
        if sequence:
            current = conn.execute("SELECT seq FROM sqlite_sequence WHERE name=?", (table,)).fetchone()
            if current:
                conn.execute("UPDATE sqlite_sequence SET seq=max(seq,?) WHERE name=?", (sequence[0], table))
            else:
                conn.execute("INSERT INTO sqlite_sequence(name,seq) VALUES(?,?)", (table, sequence[0]))

    def rebuild_claim_states(self, schema):
        self._rebuild_table(schema, "claims")
        conn = self.connection
        # Dropping claims removes its triggers and indexes. Reuse the canonical SQL.
        for prefix in ("CREATE UNIQUE INDEX IF NOT EXISTS one_active_claim_per_item",
                       "CREATE UNIQUE INDEX IF NOT EXISTS one_release_per_item",
                       "CREATE INDEX IF NOT EXISTS claim_attempts",
                       "CREATE TRIGGER IF NOT EXISTS claim_status_guard",
                       "CREATE TRIGGER IF NOT EXISTS approval_guard"):
            rest = schema.split(prefix, 1)[1]
            end = " END;" if "TRIGGER" in prefix else ";"
            conn.execute(prefix + rest.split(end, 1)[0] + end)

    def add_missing_columns(self):
        for table, column, definition in NEW_COLUMNS:
            if column not in self.columns(table):
                self.connection.execute(f"ALTER TABLE {table} ADD COLUMN {column} {definition}")

    def normalize_display_name(self):
        columns = self.connection.execute("PRAGMA table_xinfo(users)").fetchall()
        name_column = next(row for row in columns if row["name"] == "name")
        if name_column["hidden"] != 0:  # already a generated column
            return
        self.connection.execute("DROP TRIGGER IF EXISTS users_sync_display_name_insert")
        self.connection.execute("DROP TRIGGER IF EXISTS users_sync_display_name")
        for row in self.connection.execute("SELECT id, name, first_name, last_name FROM users"):
            if row["name"] and not (row["first_name"] or "").strip() and not (row["last_name"] or "").strip():
                first, middle, last, suffix = split_display_name(row["name"])
                self.connection.execute(
                    "UPDATE users SET first_name=?, middle_name=?, last_name=?, suffix=? WHERE id=?",
                    (first, middle, last, suffix, row["id"]),
                )
        self.connection.execute("ALTER TABLE users DROP COLUMN name")
        self.connection.execute("""ALTER TABLE users ADD COLUMN name TEXT
            GENERATED ALWAYS AS (trim(
    trim(first_name) || ' ' ||
    CASE WHEN trim(middle_name) != '' THEN trim(middle_name) || ' ' ELSE '' END ||
    trim(last_name) ||
    CASE WHEN trim(suffix) != '' THEN ' ' || trim(suffix) ELSE '' END
 )) VIRTUAL""")

    def normalize_claim_answers(self):
        if "answers" not in self.columns("claims"):
            return
        repository = ClaimAnswers(self.connection)
        for row in self.connection.execute("SELECT id, answers FROM claims"):
            try:
                answers = json.loads(row["answers"])
            except (ValueError, TypeError) as error:
                raise ValueError(f"Cannot migrate answers for claim {row['id']}: invalid JSON") from error
            if not isinstance(answers, dict):
                raise ValueError(f"Cannot migrate answers for claim {row['id']}: expected an object")
            for question, answer in answers.items():
                if (not isinstance(question, str) or not question.strip()
                        or not isinstance(answer, str) or not answer.strip() or len(answer) > 3000):
                    raise ValueError(f"Cannot migrate answers for claim {row['id']}: invalid answer")
            repository.save(row["id"], answers)
        # Remove the old copy only after every answer has been copied successfully.
        self.connection.execute("ALTER TABLE claims DROP COLUMN answers")
