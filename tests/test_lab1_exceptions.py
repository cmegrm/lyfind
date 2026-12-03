"""Finals Lab Activity 1: Backend Exception Handling tests (2 valid + 3 invalid scenarios).

Demonstrates:
- Built-in exceptions (ValueError) and custom exceptions (DomainError, InvalidStateChange)
  raised before any invalid state changes occur.
- try / except / else / finally at the transaction and web handling boundaries.
- Preservation of valid object/database state and uninterrupted unrelated valid operations.
"""
import tempfile
import unittest
from pathlib import Path

from lyfind.database import Database
from lyfind.domain import Claim, InvalidStateChange, Item
from lyfind.matching import ScoreWeights
from lyfind.seed import sample_image, seed_demo
from lyfind.services import Service
from lyfind.users import DomainError, User


class Lab1BackendExceptionHandlingTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.uploads = self.root / "uploads"
        self.uploads.mkdir()
        self.db = Database(self.root / "lab1.sqlite3")
        self.db.initialize()
        seed_demo(self.db, self.uploads)
        self.service = Service(self.db, upload_dir=self.uploads)
        with self.db.connect() as conn:
            self.student = User.from_row(conn.execute("SELECT * FROM users WHERE role='student' LIMIT 1").fetchone())
            self.admin = User.from_row(conn.execute("SELECT * FROM users WHERE role='admin' LIMIT 1").fetchone())

    def _save_photo(self, user, kind):
        name = f"{kind}.png"
        (self.uploads / name).write_bytes(sample_image())
        with self.db.connect() as conn:
            cur = conn.execute(
                "INSERT INTO uploads(owner_id,kind,path,mime,original_name) VALUES(?,?,?,?,?)",
                (user.id, kind, name, "image/png", name),
            )
            return cur.lastrowid

    # ---------- VALID SCENARIO 1 ----------
    def test_valid_1_create_lost_report_and_receive_found_item(self):
        """Valid inputs create a lost report and a CSA inventory item cleanly."""
        lost = self.service.create_lost_report(self.student, {
            "category": "bottle",
            "color": "Blue",
            "brand": "Aquaflask",
            "place": "Library",
            "date_lost": "2026-12-01",
            "time_lost": "Morning",
            "description": "Blue insulated water bottle with LPU sticker",
            "identifying_marks": "Initials K.G. under the cap",
        })
        self.assertEqual(lost["status"], "open")
        self.assertEqual(lost["category"], "bottle")

        photo_id = self._save_photo(self.admin, "item_photo")
        item = self.service.receive_item(self.admin, {
            "category": "bottle",
            "color": "Blue",
            "brand": "Aquaflask",
            "place": "Library",
            "date_found": "2026-12-02",
            "description": "Blue insulated water bottle",
            "private_details": "Initials K.G. under cap",
            "photo_id": photo_id,
        })
        self.assertEqual(item["status"], "available")
        self.assertEqual(item["category"], "bottle")

    # ---------- VALID SCENARIO 2 ----------
    def test_valid_2_domain_objects_follow_valid_lifecycle_steps(self):
        """Item and Claim advance through every allowed step when rules are respected."""
        item = Item(item_id=10, status="available")
        item.change_status("under_verification")
        item.change_status("released")
        self.assertEqual(item.status, "released")

        claim = Claim(claim_id=20, status="step1_pending")
        claim.advance("step2_pending")
        claim.record_consent()
        claim.advance("verified")
        claim.advance("approved")
        claim.advance("released")
        self.assertEqual(claim.status, "released")
        self.assertTrue(claim.consent)

    # ---------- INVALID SCENARIO 1: MISSING RECORD ----------
    def test_invalid_1_missing_record_raises_404_and_keeps_system_working(self):
        """Looking up a missing claim ID raises DomainError (404), leaves DB unchanged, and allows valid work."""
        with self.db.connect() as conn:
            before_claims = conn.execute("SELECT COUNT(*) FROM claims").fetchone()[0]
            before_reports = conn.execute("SELECT COUNT(*) FROM lost_reports").fetchone()[0]

        with self.assertRaises(DomainError) as ctx:
            self.service.verify_online(self.admin, 999999, True, "")

        self.assertEqual(ctx.exception.status, 404)
        self.assertIn("no longer available", str(ctx.exception))

        # Database state remained untouched after rollback
        with self.db.connect() as conn:
            self.assertEqual(conn.execute("SELECT COUNT(*) FROM claims").fetchone()[0], before_claims)
            self.assertEqual(conn.execute("SELECT COUNT(*) FROM lost_reports").fetchone()[0], before_reports)

        # Unrelated valid operation immediately after still succeeds
        created = self.service.create_lost_report(self.student, {
            "category": "keys",
            "color": "Silver",
            "brand": "Unknown",
            "place": "Canteen",
            "date_lost": "2026-12-01",
            "time_lost": "Afternoon",
            "description": "Two silver keys on a red lanyard",
            "identifying_marks": "Small brass padlock key",
        })
        self.assertEqual(created["status"], "open")

    # ---------- INVALID SCENARIO 2: INVALID INPUT VALUE ----------
    def test_invalid_2_invalid_input_raises_builtin_value_error_and_domain_error(self):
        """Invalid input values raise built-in ValueError / DomainError before creating bad state."""
        # Built-in ValueError: matching weights must be non-negative and total 100
        with self.assertRaises(ValueError) as val_ctx:
            ScoreWeights(photo=-10, text_image=14, description=14, category=4, color=8, brand=6, place=10, date=8)
        self.assertIn("total 100", str(val_ctx.exception))

        # Invalid report input (unknown category + bad date) raises DomainError and writes 0 rows
        with self.db.connect() as conn:
            before_reports = conn.execute("SELECT COUNT(*) FROM lost_reports").fetchone()[0]

        with self.assertRaises(DomainError):
            self.service.create_lost_report(self.student, {
                "category": "not_a_real_category",
                "color": "Black",
                "brand": "Generic",
                "place": "Library",
                "date_lost": "not-a-date",
                "time_lost": "Morning",
                "description": "Invalid test item",
                "identifying_marks": "None",
            })

        with self.db.connect() as conn:
            self.assertEqual(conn.execute("SELECT COUNT(*) FROM lost_reports").fetchone()[0], before_reports)

        # Unrelated valid operation still succeeds
        valid_weights = ScoreWeights()
        self.assertEqual(valid_weights.photo, 36)

    # ---------- INVALID SCENARIO 3: PROJECT BUSINESS-RULE VIOLATION ----------
    def test_invalid_3_business_rule_violation_raises_custom_exception_and_preserves_state(self):
        """Skipping verification or omitting consent raises custom InvalidStateChange before state changes."""
        item = Item(item_id=101, status="available")
        with self.assertRaises(InvalidStateChange) as item_ctx:
            item.change_status("released")  # cannot skip under_verification
        self.assertIn("cannot skip", str(item_ctx.exception))
        # Valid object state is preserved
        self.assertEqual(item.status, "available")

        claim = Claim(claim_id=202, status="step2_pending", consent=False)
        with self.assertRaises(InvalidStateChange) as claim_ctx:
            claim.advance("verified")  # cannot verify before in-person consent
        self.assertIn("office check", str(claim_ctx.exception))
        # Valid object state is preserved
        self.assertEqual(claim.status, "step2_pending")
        self.assertFalse(claim.consent)

        # Valid operations on those same objects still succeed afterwards
        item.change_status("under_verification")
        self.assertEqual(item.status, "under_verification")
        claim.record_consent()
        claim.advance("verified")
        self.assertEqual(claim.status, "verified")


if __name__ == "__main__":
    unittest.main()
