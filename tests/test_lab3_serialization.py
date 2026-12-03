"""Finals Lab Activity 3: Object Serialization tests.

Verifies:
- Explicit JSON conversion of Claim domain objects (no pickle).
- Saving 3 records, clearing in-memory state, restoring Claim objects, and calling domain methods on them.
- Safe handling of malformed JSON syntax and invalid serialized records without exposing confidential data.
"""
import tempfile
import unittest
from pathlib import Path

from lyfind.database import Database
from lyfind.domain import Claim, InvalidStateChange
from lyfind.serialization import ClaimJsonStore
from lyfind.services import Service


class Lab3ObjectSerializationTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.uploads = self.root / "uploads"
        self.uploads.mkdir()
        self.json_path = self.root / "claims_state.json"
        self.db = Database(self.root / "lab3.sqlite3")
        self.db.initialize()
        self.service = Service(self.db, upload_dir=self.uploads, claim_json_path=self.json_path)

    def test_1_save_clear_restore_and_use_reconstructed_claims(self):
        """Save 3 Claim objects to JSON, clear memory, restore them, and use domain behavior."""
        c1 = Claim(claim_id=101, status="step1_pending", consent=False)
        c2 = Claim(claim_id=102, status="step2_pending", consent=False)
        c3 = Claim(claim_id=103, status="verified", consent=True)
        claims = [c1, c2, c3]

        saved = self.service.save_claims_json(claims)
        self.assertTrue(saved["ok"])
        self.assertEqual(saved["format"], "json")
        self.assertEqual(saved["count"], 3)

        # Ensure only safe state is stored (no passwords, emails, or tokens)
        raw_text = self.json_path.read_text(encoding="utf-8")
        self.assertNotIn("password", raw_text.lower())
        self.assertNotIn("email", raw_text.lower())

        # Clear in-memory state completely
        claims.clear()
        self.assertEqual(len(claims), 0)

        # Restore validated Claim objects from JSON
        loaded = self.service.load_claims_json()
        self.assertTrue(loaded["ok"])
        self.assertEqual(loaded["count"], 3)
        restored = loaded["claims"]
        self.assertTrue(all(isinstance(obj, Claim) for obj in restored))
        self.assertEqual([(c.claim_id, c.status, c.consent) for c in restored], [
            (101, "step1_pending", False),
            (102, "step2_pending", False),
            (103, "verified", True),
        ])

        # Confirm restored objects still enforce business rules cleanly
        restored[0].advance("step2_pending")
        self.assertEqual(restored[0].status, "step2_pending")
        restored[1].record_consent()
        restored[1].advance("verified")
        self.assertEqual(restored[1].status, "verified")
        restored[2].advance("approved")
        self.assertEqual(restored[2].status, "approved")
        with self.assertRaises(InvalidStateChange):
            restored[0].advance("released")

    def test_2_malformed_json_and_invalid_record_handled_safely(self):
        """Malformed JSON or invalid saved fields return safe errors without crashing."""
        store = ClaimJsonStore(self.json_path)

        # Case A: Malformed JSON text
        self.json_path.write_text("{broken json syntax", encoding="utf-8")
        bad_syntax = store.load_claims()
        self.assertFalse(bad_syntax["ok"])
        self.assertEqual(bad_syntax["claims"], [])
        self.assertIn("malformed json", bad_syntax["error"].lower())

        # Case B: Valid JSON, invalid Claim status value
        self.json_path.write_text('[{"claim_id": 5, "status": "hacked_status", "consent": false}]', encoding="utf-8")
        bad_record = store.load_claims()
        self.assertFalse(bad_record["ok"])
        self.assertEqual(bad_record["claims"], [])
        self.assertIn("invalid claim record", bad_record["error"].lower())

        # Valid save/load immediately afterward still works cleanly
        recovered = store.save_claims([Claim(claim_id=201, status="step1_pending", consent=False)])
        self.assertTrue(recovered["ok"])
        reloaded = store.load_claims()
        self.assertTrue(reloaded["ok"])
        self.assertEqual(reloaded["claims"][0].claim_id, 201)


if __name__ == "__main__":
    unittest.main()
