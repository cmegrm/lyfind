"""Finals Lab Activity 2: Python File Handling tests.

Verifies:
- Write ('w'), read ('r'), and append ('a') operations using `with` and UTF-8.
- Data persistence after closing and restarting the backend Service.
- Safe handling of FileNotFoundError (missing file) and PermissionError.
"""
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from lyfind.database import Database
from lyfind.file_records import LostReportFileStore
from lyfind.seed import seed_demo
from lyfind.services import Service
from lyfind.users import User


class Lab2FileHandlingTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.uploads = self.root / "uploads"
        self.uploads.mkdir()
        self.db_path = self.root / "lab2.sqlite3"
        self.log_path = self.root / "lost_reports_log.txt"
        self.db = Database(self.db_path)
        self.db.initialize()
        seed_demo(self.db, self.uploads)
        with self.db.connect() as conn:
            self.student = User.from_row(conn.execute("SELECT * FROM users WHERE role='student' LIMIT 1").fetchone())
            self.admin = User.from_row(conn.execute("SELECT * FROM users WHERE role='admin' LIMIT 1").fetchone())

    def test_1_write_read_append_and_restart_persistence(self):
        """Save (w), read (r), append (a), close, restart Service, and verify records persist."""
        # --- Session 1 (Before Restart) ---
        service_before = Service(self.db, upload_dir=self.uploads, record_log_path=self.log_path)

        # Write ('w'): create a fresh snapshot from the database
        wrote = service_before.export_lost_reports_text(self.admin)
        self.assertTrue(wrote["ok"])
        self.assertEqual(wrote["mode"], "w")
        initial_count = wrote["count"]
        self.assertGreater(initial_count, 0)

        # Read ('r'): confirm written records are readable
        read_after_write = service_before.read_lost_reports_text()
        self.assertTrue(read_after_write["ok"])
        self.assertEqual(read_after_write["count"], initial_count)

        # Append ('a'): create a new lost report (with UTF-8 characters) and append to the log
        saved = service_before.create_lost_report(self.student, {
            "category": "phone",
            "color": "Black",
            "brand": "Nothing",
            "place": "Library",
            "date_lost": "2026-12-03",
            "time_lost": "Afternoon",
            "description": "Black Nothing Phone — café sticker inside case",
            "identifying_marks": "Small scratch near camera",
        })
        self.assertEqual(saved["status"], "open")

        read_before_restart = service_before.read_lost_reports_text()
        self.assertTrue(read_before_restart["ok"])
        self.assertEqual(read_before_restart["count"], initial_count + 1)
        self.assertIn("Nothing Phone", read_before_restart["records"][-1])

        # --- Close Session 1 and Restart (Session 2) ---
        del service_before
        restarted_db = Database(self.db_path)
        service_after = Service(restarted_db, upload_dir=self.uploads, record_log_path=self.log_path)

        read_after_restart = service_after.read_lost_reports_text()
        self.assertTrue(read_after_restart["ok"])
        self.assertEqual(read_after_restart["count"], initial_count + 1)
        self.assertEqual(read_after_restart["records"], read_before_restart["records"])
        self.assertIn("café sticker", read_after_restart["records"][-1])

    def test_2_missing_file_error_handled_safely(self):
        """Reading a missing text file returns a clear message and allows safe continuation."""
        missing_path = self.root / "does_not_exist.txt"
        store = LostReportFileStore(missing_path)

        result = store.read_records()
        self.assertFalse(result["ok"])
        self.assertEqual(result["records"], [])
        self.assertIn("not found", result["error"].lower())

        # Safe continuation: appending afterward creates the file cleanly
        appended = store.append_record({
            "id": 99,
            "category": "keys",
            "color": "Silver",
            "brand": "Unknown",
            "place": "Canteen",
            "description": "Silver locker key on blue tag",
        })
        self.assertTrue(appended["ok"])
        after = store.read_records()
        self.assertTrue(after["ok"])
        self.assertEqual(after["count"], 1)

    def test_3_permission_error_handled_safely(self):
        """PermissionError during read, write, or append returns a clear message without crashing."""
        store = LostReportFileStore(self.log_path)
        sample = {
            "id": 50,
            "category": "bottle",
            "color": "Blue",
            "brand": "Aquaflask",
            "place": "Gym",
            "description": "Blue water bottle",
        }

        with patch("builtins.open", side_effect=PermissionError("Access denied")):
            res_write = store.write_records([sample])
            res_append = store.append_record(sample)
            res_read = store.read_records()

        for res in (res_write, res_append, res_read):
            self.assertFalse(res["ok"])
            self.assertIn("permission denied", res["error"].lower())

        # Safe continuation: normal backend report creation still succeeds even if file append hits PermissionError
        service = Service(self.db, upload_dir=self.uploads, record_log_path=self.log_path)
        with patch("lyfind.file_records.open", side_effect=PermissionError("Read-only folder"), create=True):
            created = service.create_lost_report(self.student, {
                "category": "bags",
                "color": "Black",
                "brand": "Herschel",
                "place": "East Building",
                "date_lost": "2026-12-03",
                "time_lost": "Morning",
                "description": "Black canvas backpack",
                "identifying_marks": "Keychain on front zip",
            })
        self.assertEqual(created["status"], "open")


if __name__ == "__main__":
    unittest.main()
