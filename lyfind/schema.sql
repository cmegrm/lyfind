PRAGMA foreign_keys = ON;
-- Name parts are the source of truth. The display name is computed, never
-- stored separately, so editing a name cannot leave a stale display value.
CREATE TABLE IF NOT EXISTS users (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 name TEXT GENERATED ALWAYS AS (trim(
    trim(first_name) || ' ' ||
    CASE WHEN trim(middle_name) != '' THEN trim(middle_name) || ' ' ELSE '' END ||
    trim(last_name) ||
    CASE WHEN trim(suffix) != '' THEN ' ' || trim(suffix) ELSE '' END
 )) VIRTUAL,
 email TEXT NOT NULL UNIQUE COLLATE NOCASE,
 role TEXT NOT NULL CHECK(role IN ('student','professor','guest','staff','admin')),
 password_hash TEXT,
 active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1)),
 blocked INTEGER NOT NULL DEFAULT 0 CHECK(blocked IN (0,1)),
 email_verified INTEGER NOT NULL DEFAULT 1 CHECK(email_verified IN (0,1)),
 student_number TEXT NOT NULL DEFAULT '',
 phone TEXT NOT NULL DEFAULT '',
 first_name TEXT NOT NULL DEFAULT '',
 middle_name TEXT NOT NULL DEFAULT '',
 last_name TEXT NOT NULL DEFAULT '',
 suffix TEXT NOT NULL DEFAULT '',
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE TABLE IF NOT EXISTS feedback (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 user_id INTEGER NOT NULL REFERENCES users(id),
 message TEXT NOT NULL CHECK(length(message) BETWEEN 1 AND 2000),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE INDEX IF NOT EXISTS feedback_user_date ON feedback(user_id, created_at);
CREATE TABLE IF NOT EXISTS uploads (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 owner_id INTEGER NOT NULL REFERENCES users(id),
 claim_id INTEGER REFERENCES claims(id),
 kind TEXT NOT NULL,
 path TEXT NOT NULL,
 mime TEXT NOT NULL,
 original_name TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE TABLE IF NOT EXISTS lost_reports (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 owner_id INTEGER NOT NULL REFERENCES users(id),
 category TEXT NOT NULL, description TEXT NOT NULL, color TEXT NOT NULL DEFAULT '',
 brand TEXT NOT NULL DEFAULT '', place TEXT NOT NULL, date_lost TEXT NOT NULL,
 identifying_marks TEXT NOT NULL DEFAULT '', photo_id INTEGER REFERENCES uploads(id),
 time_lost TEXT NOT NULL DEFAULT '',
 status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','closed')),
 flagged INTEGER NOT NULL DEFAULT 0 CHECK(flagged IN (0,1)),
 hidden INTEGER NOT NULL DEFAULT 0 CHECK(hidden IN (0,1)),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE TABLE IF NOT EXISTS found_reports (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 finder_id INTEGER NOT NULL REFERENCES users(id),
 category TEXT NOT NULL, description TEXT NOT NULL, place TEXT NOT NULL,
 date_found TEXT NOT NULL, turn_in_deadline TEXT NOT NULL,
 color TEXT NOT NULL DEFAULT '', brand TEXT NOT NULL DEFAULT '', time_found TEXT NOT NULL DEFAULT '',
 where_now TEXT NOT NULL DEFAULT 'with_me', photo_id INTEGER REFERENCES uploads(id),
 status TEXT NOT NULL DEFAULT 'awaiting_turn_in' CHECK(status IN ('awaiting_turn_in','received')),
 hidden INTEGER NOT NULL DEFAULT 0 CHECK(hidden IN (0,1)),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE TABLE IF NOT EXISTS items (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 found_report_id INTEGER UNIQUE REFERENCES found_reports(id),
 recorded_by INTEGER NOT NULL REFERENCES users(id),
 category TEXT NOT NULL, description TEXT NOT NULL, color TEXT NOT NULL DEFAULT '',
 brand TEXT NOT NULL DEFAULT '', place TEXT NOT NULL, date_found TEXT NOT NULL,
 private_details TEXT NOT NULL, photo_id INTEGER REFERENCES uploads(id),
 status TEXT NOT NULL DEFAULT 'available' CHECK(status IN ('available','under_verification','released','unclaimed')),
 received_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
 unclaimed_after_days INTEGER NOT NULL DEFAULT 30 CHECK(unclaimed_after_days > 0)
);
CREATE TABLE IF NOT EXISTS matches (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 report_id INTEGER NOT NULL REFERENCES lost_reports(id),
 item_id INTEGER NOT NULL REFERENCES items(id),
 score REAL NOT NULL CHECK(score BETWEEN 0 AND 100),
 level TEXT NOT NULL CHECK(level IN ('strong','possible')),
 method TEXT NOT NULL,
 score_details TEXT NOT NULL DEFAULT '{}',
 status TEXT NOT NULL DEFAULT 'suggested' CHECK(status IN ('suggested','confirmed','dismissed')),
 decided_by INTEGER REFERENCES users(id),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
 UNIQUE(report_id,item_id)
);
-- Additional custody photographs leave the primary inventory photograph in place.
CREATE TABLE IF NOT EXISTS item_photos (
 item_id INTEGER NOT NULL REFERENCES items(id),
 upload_id INTEGER NOT NULL UNIQUE REFERENCES uploads(id),
 position INTEGER NOT NULL CHECK(position BETWEEN 1 AND 3),
 PRIMARY KEY(item_id, position)
);
CREATE TABLE IF NOT EXISTS matching_runs (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 actor_id INTEGER NOT NULL REFERENCES users(id),
 configuration TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE TABLE IF NOT EXISTS matching_run_results (
 run_id INTEGER NOT NULL REFERENCES matching_runs(id),
 report_id INTEGER NOT NULL REFERENCES lost_reports(id),
 item_id INTEGER NOT NULL REFERENCES items(id),
 score REAL NOT NULL CHECK(score BETWEEN 0 AND 100),
 level TEXT NOT NULL CHECK(level IN ('strong','possible','lower')),
 method TEXT NOT NULL,
 PRIMARY KEY(run_id, report_id, item_id)
);
-- Store the pair independently of the ephemeral suggestions table.
CREATE TABLE IF NOT EXISTS match_feedback (
 report_id INTEGER NOT NULL REFERENCES lost_reports(id),
 item_id INTEGER NOT NULL REFERENCES items(id),
 reviewer_id INTEGER NOT NULL REFERENCES users(id),
 judgment TEXT NOT NULL CHECK(judgment IN ('same','different','uncertain')),
 score REAL NOT NULL CHECK(score BETWEEN 0 AND 100),
 scoring_version INTEGER,
 method TEXT NOT NULL,
 model TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
 PRIMARY KEY(report_id, item_id, reviewer_id)
);
CREATE TABLE IF NOT EXISTS claims (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 claimant_id INTEGER NOT NULL REFERENCES users(id),
 item_id INTEGER NOT NULL REFERENCES items(id),
 report_id INTEGER NOT NULL REFERENCES lost_reports(id),
 online_consent INTEGER NOT NULL CHECK(online_consent IN (0,1)),
 status TEXT NOT NULL DEFAULT 'step1_pending' CHECK(status IN ('step1_pending','information_required','step2_pending','verified','approved','rejected','canceled','released')),
 online_verified_by INTEGER REFERENCES users(id),
 in_person_verified_by INTEGER REFERENCES users(id),
 in_person_consent INTEGER NOT NULL DEFAULT 0 CHECK(in_person_consent IN (0,1)),
 consent_at TEXT, consent_purpose TEXT, consent_recorded_by INTEGER REFERENCES users(id),
 claimant_photo INTEGER REFERENCES uploads(id), id_photo INTEGER REFERENCES uploads(id),
 signature INTEGER REFERENCES uploads(id), evidence_captured_at TEXT,
 approved_by INTEGER REFERENCES users(id), approved_at TEXT,
 released_by INTEGER REFERENCES users(id), released_at TEXT, handover_note TEXT NOT NULL DEFAULT '',
 reason TEXT NOT NULL DEFAULT '',
 flagged INTEGER NOT NULL DEFAULT 0 CHECK(flagged IN (0,1)),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
-- 1NF: one answer per row. 2NF/3NF: answer depends on the full
-- (claim_id, question) key; user/item details belong to their parent tables.
CREATE TABLE IF NOT EXISTS claim_answers (
 claim_id INTEGER NOT NULL REFERENCES claims(id) ON DELETE CASCADE,
 question TEXT NOT NULL CHECK(length(trim(question)) > 0),
 answer TEXT NOT NULL CHECK(length(trim(answer)) BETWEEN 1 AND 3000),
 PRIMARY KEY (claim_id, question)
);
CREATE UNIQUE INDEX IF NOT EXISTS one_active_claim_per_item ON claims(item_id)
 WHERE status IN ('step1_pending','information_required','step2_pending','verified','approved');
CREATE UNIQUE INDEX IF NOT EXISTS one_release_per_item ON claims(item_id) WHERE status='released';
CREATE INDEX IF NOT EXISTS claim_attempts ON claims(claimant_id,item_id,status);
CREATE TABLE IF NOT EXISTS claim_information (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 claim_id INTEGER NOT NULL REFERENCES claims(id),
 requested_by INTEGER NOT NULL REFERENCES users(id),
 prompt TEXT NOT NULL,
 requested_at TEXT NOT NULL,
 response TEXT,
 responded_at TEXT,
 CHECK((response IS NULL) = (responded_at IS NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS one_open_information_request ON claim_information(claim_id) WHERE response IS NULL;
CREATE TABLE IF NOT EXISTS lost_report_photos (
 report_id INTEGER NOT NULL REFERENCES lost_reports(id),
 upload_id INTEGER NOT NULL UNIQUE REFERENCES uploads(id),
 position INTEGER NOT NULL CHECK(position BETWEEN 1 AND 3),
 PRIMARY KEY(report_id, position)
);
CREATE TABLE IF NOT EXISTS notifications (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 user_id INTEGER NOT NULL REFERENCES users(id),
 message TEXT NOT NULL, report_id INTEGER REFERENCES lost_reports(id), claim_id INTEGER REFERENCES claims(id),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE TABLE IF NOT EXISTS audit_logs (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 actor_id INTEGER REFERENCES users(id), action TEXT NOT NULL, detail TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE TABLE IF NOT EXISTS sessions (
 token_hash TEXT PRIMARY KEY, user_id INTEGER REFERENCES users(id),
 csrf TEXT NOT NULL, expires REAL NOT NULL, oauth_flow TEXT
);
CREATE TABLE IF NOT EXISTS login_limits (
 identity TEXT PRIMARY KEY, failures INTEGER NOT NULL DEFAULT 0, locked_until REAL NOT NULL DEFAULT 0
);
-- One-time email codes. Only a salted hash is stored; a code works once and expires.
CREATE TABLE IF NOT EXISTS email_codes (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 email TEXT NOT NULL COLLATE NOCASE,
 purpose TEXT NOT NULL CHECK(purpose IN ('school','signup')),
 salt TEXT NOT NULL, code_hash TEXT NOT NULL,
 expires REAL NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, used INTEGER NOT NULL DEFAULT 0,
 requested REAL NOT NULL
);
CREATE INDEX IF NOT EXISTS email_codes_lookup ON email_codes(email, purpose, id);
-- A desk report held until the visitor finishes Guest sign-up. No user row is created before that.
CREATE TABLE IF NOT EXISTS desk_holds (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 staff_id INTEGER NOT NULL REFERENCES users(id),
 guest_email TEXT NOT NULL COLLATE NOCASE,
 category TEXT NOT NULL, description TEXT NOT NULL, color TEXT NOT NULL DEFAULT '',
 brand TEXT NOT NULL DEFAULT '', place TEXT NOT NULL, date_lost TEXT NOT NULL,
 identifying_marks TEXT NOT NULL DEFAULT '', photo_id INTEGER REFERENCES uploads(id),
 time_lost TEXT NOT NULL DEFAULT '',
 status TEXT NOT NULL DEFAULT 'waiting' CHECK(status IN ('waiting','saved','dropped')),
 report_id INTEGER REFERENCES lost_reports(id),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE INDEX IF NOT EXISTS desk_holds_email ON desk_holds(guest_email, status);
-- Sliding-window counters for rate limits (per email and per address).
CREATE TABLE IF NOT EXISTS rate_events (
 id INTEGER PRIMARY KEY AUTOINCREMENT, bucket TEXT NOT NULL, at REAL NOT NULL
);
CREATE INDEX IF NOT EXISTS rate_lookup ON rate_events(bucket, at);
-- School emails that may sign in with a code. When this table has rows, only these emails can.
CREATE TABLE IF NOT EXISTS roster (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 email TEXT NOT NULL UNIQUE COLLATE NOCASE,
 name TEXT NOT NULL DEFAULT '', student_number TEXT NOT NULL DEFAULT '',
 role TEXT NOT NULL DEFAULT 'student' CHECK(role IN ('student','professor')),
 active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1)),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now'))
);
CREATE TRIGGER IF NOT EXISTS audit_no_update BEFORE UPDATE ON audit_logs BEGIN SELECT RAISE(ABORT,'Audit logs are append-only'); END;
CREATE TRIGGER IF NOT EXISTS audit_no_delete BEFORE DELETE ON audit_logs BEGIN SELECT RAISE(ABORT,'Audit logs are append-only'); END;
CREATE TRIGGER IF NOT EXISTS item_status_guard BEFORE UPDATE OF status ON items
 WHEN NEW.status != OLD.status AND NOT (
 (OLD.status='available' AND NEW.status IN ('under_verification','unclaimed')) OR
 (OLD.status='under_verification' AND NEW.status IN ('available','released')))
 BEGIN SELECT RAISE(ABORT,'Invalid item status transition'); END;
CREATE TRIGGER IF NOT EXISTS claim_status_guard BEFORE UPDATE OF status ON claims
 WHEN NEW.status != OLD.status AND NOT (
 (OLD.status='step1_pending' AND NEW.status IN ('step2_pending','information_required','rejected','canceled')) OR
 (OLD.status='information_required' AND NEW.status IN ('step1_pending','rejected','canceled')) OR
 (OLD.status='step2_pending' AND NEW.status IN ('verified','rejected','canceled')) OR
 (OLD.status='verified' AND NEW.status IN ('approved','rejected','canceled')) OR
 (OLD.status='approved' AND NEW.status IN ('released','canceled')))
 BEGIN SELECT RAISE(ABORT,'Invalid claim status transition'); END;
CREATE TRIGGER IF NOT EXISTS approval_guard BEFORE UPDATE OF status ON claims
 WHEN NEW.status IN ('verified','approved','released') AND
 (NEW.in_person_consent != 1 OR NEW.consent_at IS NULL OR NEW.online_verified_by IS NULL OR
 (NEW.status IN ('approved','released') AND (NEW.in_person_verified_by IS NULL OR NEW.claimant_photo IS NULL OR NEW.id_photo IS NULL OR NEW.signature IS NULL)))
 BEGIN SELECT RAISE(ABORT,'Verification consent and evidence are required'); END;

CREATE TABLE IF NOT EXISTS submission_receipts (
 user_id INTEGER NOT NULL REFERENCES users(id),
 operation TEXT NOT NULL,
 submission_id TEXT NOT NULL,
 payload_hash TEXT NOT NULL,
 receipt TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
 PRIMARY KEY(user_id, operation, submission_id)
);

CREATE TABLE IF NOT EXISTS ai_match_cache (
 cache_key TEXT PRIMARY KEY,
 method TEXT NOT NULL,
 details TEXT NOT NULL
);

CREATE VIEW IF NOT EXISTS vw_available_items AS
SELECT i.id AS item_id, i.found_report_id, i.category, i.description, i.color, i.brand,
       i.place, i.date_found, i.received_at, i.unclaimed_after_days,
       u.email AS recorded_by_email, p.path AS photo_path
FROM items i
JOIN users u ON i.recorded_by = u.id
LEFT JOIN uploads p ON i.photo_id = p.id
WHERE i.status = 'available';

CREATE VIEW IF NOT EXISTS vw_open_lost_reports AS
SELECT r.id AS report_id, r.owner_id, u.email AS owner_email, u.role AS owner_role,
       r.category, r.description, r.color, r.brand, r.place, r.date_lost,
       r.time_lost, r.flagged, r.created_at
FROM lost_reports r
JOIN users u ON r.owner_id = u.id
WHERE r.status = 'open' AND r.hidden = 0;

CREATE VIEW IF NOT EXISTS vw_active_claims AS
SELECT c.id AS claim_id, c.status AS claim_status, c.claimant_id, u.email AS claimant_email,
       c.item_id, i.category AS item_category, i.description AS item_description,
       i.status AS item_status, c.report_id, r.place AS report_place, c.flagged, c.created_at
FROM claims c
JOIN users u ON c.claimant_id = u.id
JOIN items i ON c.item_id = i.id
JOIN lost_reports r ON c.report_id = r.id
WHERE c.status IN ('step1_pending','information_required','step2_pending','verified','approved');

CREATE VIEW IF NOT EXISTS vw_pending_matches AS
SELECT m.id AS match_id, m.report_id, m.item_id, m.score, m.level, m.method,
       r.category AS report_category, r.place AS report_place,
       i.category AS item_category, i.place AS item_place, m.created_at
FROM matches m
JOIN lost_reports r ON m.report_id = r.id
JOIN items i ON m.item_id = i.id
WHERE m.status = 'suggested';
