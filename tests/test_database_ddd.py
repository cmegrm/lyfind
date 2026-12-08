"""Database Design Document (DDD) Acceptance Tests (Appendix E: T-01 through T-10)."""
import sqlite3
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from lyfind.claim_answers import ClaimAnswers
from lyfind.database import Database
from lyfind.mysql_database import TABLES, VIEWS
from lyfind.mysql_schema import export_mysql_ddl, view_definitions
from lyfind.seed import seed_demo


class DatabaseDDDAcceptanceTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.db = Database(self.root / "ddd.sqlite3")
        self.db.initialize()
        seed_demo(self.db, self.root / "uploads")

    def _first_ids(self, conn):
        student_id = conn.execute("SELECT id FROM users WHERE role='student' LIMIT 1").fetchone()[0]
        admin_id = conn.execute("SELECT id FROM users WHERE role='admin' LIMIT 1").fetchone()[0]
        upload_id = conn.execute("SELECT id FROM uploads LIMIT 1").fetchone()[0]
        return student_id, admin_id, upload_id

    def test_T01_unique_email_case_insensitive_and_roster(self):
        with self.db.connect() as conn:
            existing = conn.execute("SELECT email FROM users LIMIT 1").fetchone()[0]
            with self.assertRaises(sqlite3.IntegrityError):
                conn.execute("INSERT INTO users(email,role) VALUES(?, 'student')", (existing.upper(),))
            conn.execute("INSERT INTO roster(email,name,role) VALUES('unique.ddd@lpu.edu.ph','Test','student')")
            with self.assertRaises(sqlite3.IntegrityError):
                conn.execute("INSERT INTO roster(email,name,role) VALUES('UNIQUE.DDD@lpu.edu.ph','Dup','student')")

    def test_T02_foreign_key_enforcement(self):
        with self.db.connect() as conn:
            self.assertEqual(conn.execute("PRAGMA foreign_keys").fetchone()[0], 1)
            with self.assertRaises(sqlite3.IntegrityError):
                conn.execute(
                    "INSERT INTO lost_reports(owner_id,category,description,place,date_lost) "
                    "VALUES(999999,'wallets','Black wallet','Canteen','2026-12-01')"
                )
            with self.assertRaises(sqlite3.IntegrityError):
                conn.execute(
                    "INSERT INTO claim_answers(claim_id,question,answer) VALUES(999999,'mark','Inside pocket')"
                )

    def test_T03_domain_check_constraints(self):
        with self.db.connect() as conn:
            student_id, admin_id, _ = self._first_ids(conn)
            report_id = conn.execute("SELECT id FROM lost_reports LIMIT 1").fetchone()[0]
            item_id = conn.execute("SELECT id FROM items LIMIT 1").fetchone()[0]
            with self.assertRaises(sqlite3.IntegrityError):
                conn.execute("INSERT INTO users(email,role) VALUES('badrole@lpu.edu.ph','superadmin')")
            with self.assertRaises(sqlite3.IntegrityError):
                conn.execute(
                    "INSERT INTO matches(report_id,item_id,score,level,method) VALUES(?,?,105.0,'strong','rules')",
                    (report_id, item_id),
                )
            with self.assertRaises(sqlite3.IntegrityError):
                conn.execute(
                    "INSERT INTO items(recorded_by,category,description,place,date_found,private_details,status) "
                    "VALUES(?,'bags','Blue bag','Lobby','2026-12-01','Tag','lost_forever')",
                    (admin_id,),
                )
            with self.assertRaises(sqlite3.IntegrityError):
                conn.execute(
                    "INSERT INTO items(recorded_by,category,description,place,date_found,private_details,unclaimed_after_days) "
                    "VALUES(?,'bags','Blue bag','Lobby','2026-12-01','Tag',0)",
                    (admin_id,),
                )
            with self.assertRaises(sqlite3.IntegrityError):
                conn.execute("INSERT INTO feedback(user_id,message) VALUES(?, '')", (student_id,))

    def test_T04_partial_unique_business_indexes(self):
        with self.db.connect() as conn:
            student_id, admin_id, _ = self._first_ids(conn)
            item_id = conn.execute(
                "INSERT INTO items(recorded_by,category,description,place,date_found,private_details,status) "
                "VALUES(?,'wallets','Leather wallet','Library','2026-12-01','Student ID inside','available')",
                (admin_id,),
            ).lastrowid
            r1 = conn.execute(
                "INSERT INTO lost_reports(owner_id,category,description,place,date_lost) "
                "VALUES(?,'wallets','Wallet 1','Library','2026-12-01')",
                (student_id,),
            ).lastrowid
            r2 = conn.execute(
                "INSERT INTO lost_reports(owner_id,category,description,place,date_lost) "
                "VALUES(?,'wallets','Wallet 2','Library','2026-12-01')",
                (student_id,),
            ).lastrowid
            c1 = conn.execute(
                "INSERT INTO claims(claimant_id,item_id,report_id,online_consent,status) VALUES(?,?,?,1,'step1_pending')",
                (student_id, item_id, r1),
            ).lastrowid
            with self.assertRaises(sqlite3.IntegrityError):
                conn.execute(
                    "INSERT INTO claims(claimant_id,item_id,report_id,online_consent,status) VALUES(?,?,?,1,'step1_pending')",
                    (student_id, item_id, r2),
                )
            conn.execute(
                "INSERT INTO claim_information(claim_id,requested_by,prompt,requested_at) "
                "VALUES(?,?,'Describe inside card','2026-12-01T10:00:00Z')",
                (c1, admin_id),
            )
            with self.assertRaises(sqlite3.IntegrityError):
                conn.execute(
                    "INSERT INTO claim_information(claim_id,requested_by,prompt,requested_at) "
                    "VALUES(?,?,'Second open question','2026-12-01T10:05:00Z')",
                    (c1, admin_id),
                )

    def test_T05_audit_log_append_only_triggers(self):
        with self.db.connect() as conn:
            admin_id = conn.execute("SELECT id FROM users WHERE role='admin' LIMIT 1").fetchone()[0]
            log_id = conn.execute(
                "INSERT INTO audit_logs(actor_id,action,detail) VALUES(?,'DDD_TEST','Immutable entry')",
                (admin_id,),
            ).lastrowid
            with self.assertRaisesRegex(sqlite3.IntegrityError, "Audit logs are append-only"):
                conn.execute("UPDATE audit_logs SET detail='Tampered' WHERE id=?", (log_id,))
            with self.assertRaisesRegex(sqlite3.IntegrityError, "Audit logs are append-only"):
                conn.execute("DELETE FROM audit_logs WHERE id=?", (log_id,))

    def test_T06_workflow_state_transition_triggers(self):
        with self.db.connect() as conn:
            student_id, admin_id, _ = self._first_ids(conn)
            item_id = conn.execute(
                "INSERT INTO items(recorded_by,category,description,place,date_found,private_details,status) "
                "VALUES(?,'electronics','Earbuds','Gym','2026-12-01','Scratch near hinge','available')",
                (admin_id,),
            ).lastrowid
            with self.assertRaisesRegex(sqlite3.IntegrityError, "Invalid item status transition"):
                conn.execute("UPDATE items SET status='released' WHERE id=?", (item_id,))
            report_id = conn.execute(
                "INSERT INTO lost_reports(owner_id,category,description,place,date_lost) "
                "VALUES(?,'electronics','Earbuds','Gym','2026-12-01')",
                (student_id,),
            ).lastrowid
            claim_id = conn.execute(
                "INSERT INTO claims(claimant_id,item_id,report_id,online_consent,status) VALUES(?,?,?,1,'step1_pending')",
                (student_id, item_id, report_id),
            ).lastrowid
            conn.execute("UPDATE claims SET status='rejected' WHERE id=?", (claim_id,))
            with self.assertRaisesRegex(sqlite3.IntegrityError, "Invalid claim status transition"):
                conn.execute("UPDATE claims SET status='step2_pending' WHERE id=?", (claim_id,))

    def test_T07_approval_guard_blocks_missing_consent_or_evidence(self):
        with self.db.connect() as conn:
            student_id, admin_id, upload_id = self._first_ids(conn)
            item_id = conn.execute(
                "INSERT INTO items(recorded_by,category,description,place,date_found,private_details,status) "
                "VALUES(?,'ids','Student ID','Gate 1','2026-12-01','2024-0001','available')",
                (admin_id,),
            ).lastrowid
            report_id = conn.execute(
                "INSERT INTO lost_reports(owner_id,category,description,place,date_lost) "
                "VALUES(?,'ids','Student ID','Gate 1','2026-12-01')",
                (student_id,),
            ).lastrowid
            claim_id = conn.execute(
                "INSERT INTO claims(claimant_id,item_id,report_id,online_consent,status) VALUES(?,?,?,1,'step1_pending')",
                (student_id, item_id, report_id),
            ).lastrowid
            conn.execute("UPDATE claims SET status='step2_pending', online_verified_by=? WHERE id=?", (admin_id, claim_id))
            with self.assertRaisesRegex(sqlite3.IntegrityError, "Verification consent and evidence are required"):
                conn.execute("UPDATE claims SET status='verified' WHERE id=?", (claim_id,))
            conn.execute(
                "UPDATE claims SET status='verified', in_person_consent=1, consent_at='2026-12-01T11:00:00Z' WHERE id=?",
                (claim_id,),
            )
            with self.assertRaisesRegex(sqlite3.IntegrityError, "Verification consent and evidence are required"):
                conn.execute("UPDATE claims SET status='approved' WHERE id=?", (claim_id,))
            conn.execute(
                "UPDATE claims SET status='approved', in_person_verified_by=?, claimant_photo=?, id_photo=?, signature=? WHERE id=?",
                (admin_id, upload_id, upload_id, upload_id, claim_id),
            )
            self.assertEqual(conn.execute("SELECT status FROM claims WHERE id=?", (claim_id,)).fetchone()[0], "approved")

    def test_T08_operational_sql_views_return_expected_rows(self):
        with self.db.connect() as conn:
            student_id, admin_id, _ = self._first_ids(conn)
            item_id = conn.execute(
                "INSERT INTO items(recorded_by,category,description,place,date_found,private_details,status) "
                "VALUES(?,'keys','Silver key','Library','2026-12-01','Green tag','available')",
                (admin_id,),
            ).lastrowid
            report_id = conn.execute(
                "INSERT INTO lost_reports(owner_id,category,description,place,date_lost,status,hidden) "
                "VALUES(?,'keys','Silver key','Library','2026-12-01','open',0)",
                (student_id,),
            ).lastrowid
            conn.execute(
                "INSERT INTO matches(report_id,item_id,score,level,method,status) VALUES(?,?,88.5,'strong','rules','suggested')",
                (report_id, item_id),
            )
            self.assertTrue(any(r["item_id"] == item_id for r in conn.execute("SELECT * FROM vw_available_items")))
            self.assertTrue(any(r["report_id"] == report_id for r in conn.execute("SELECT * FROM vw_open_lost_reports")))
            self.assertGreaterEqual(len(conn.execute("SELECT * FROM vw_active_claims").fetchall()), 1)
            self.assertTrue(any(r["item_id"] == item_id and r["report_id"] == report_id for r in conn.execute("SELECT * FROM vw_pending_matches")))

    def test_T09_3nf_claim_answers_and_virtual_user_name(self):
        with self.db.connect() as conn:
            student_id, admin_id, _ = self._first_ids(conn)
            uid = conn.execute(
                "INSERT INTO users(email,role,first_name,middle_name,last_name,suffix) "
                "VALUES('ddd.name@lpu.edu.ph','student','Juan','Dela','Cruz','Jr.')"
            ).lastrowid
            self.assertEqual(conn.execute("SELECT name FROM users WHERE id=?", (uid,)).fetchone()[0], "Juan Dela Cruz Jr.")
            item_id = conn.execute(
                "INSERT INTO items(recorded_by,category,description,place,date_found,private_details,status) "
                "VALUES(?,'bags','Backpack','Canteen','2026-12-01','Blue pin','available')",
                (admin_id,),
            ).lastrowid
            report_id = conn.execute(
                "INSERT INTO lost_reports(owner_id,category,description,place,date_lost) "
                "VALUES(?,'bags','Backpack','Canteen','2026-12-01')",
                (student_id,),
            ).lastrowid
            claim_id = conn.execute(
                "INSERT INTO claims(claimant_id,item_id,report_id,online_consent) VALUES(?,?,?,1)",
                (uid, item_id, report_id),
            ).lastrowid
            ClaimAnswers(conn).save(claim_id, {"distinctive_mark": "Blue pin inside front pocket"})
            conn.execute("DELETE FROM claims WHERE id=?", (claim_id,))
            self.assertEqual(conn.execute("SELECT COUNT(*) FROM claim_answers WHERE claim_id=?", (claim_id,)).fetchone()[0], 0)

    def test_T10_backup_integrity_and_mysql_ddl_export(self):
        backup_dir = self.db.backup(self.root / "uploads", self.root / "backups")
        self.assertTrue((backup_dir / "ddd.sqlite3").exists())
        check = self.db.check()
        self.assertTrue(check["ok"], check)
        ddl = export_mysql_ddl("lyfind_")
        self.assertEqual(len(TABLES), 25)
        self.assertEqual(len(VIEWS), 4)
        for table in TABLES:
            self.assertIn(f"CREATE TABLE IF NOT EXISTS `lyfind_{table}`", ddl)
        for view_name, _ in view_definitions("lyfind_"):
            self.assertIn(f"CREATE OR REPLACE VIEW `{view_name}`", ddl)
        for trig in ("audit_no_update", "audit_no_delete", "item_status_guard", "claim_status_guard", "approval_guard"):
            self.assertIn(f"CREATE TRIGGER `lyfind_{trig}`", ddl)


if __name__ == "__main__":
    unittest.main()
