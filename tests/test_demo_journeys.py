"""Academic smoke scenarios against a disposable HTTP/database instance."""
import base64
from datetime import date
import os
from pathlib import Path
import unittest
from unittest.mock import patch

import test_auth_http as http_test
from lyfind.ai_runtime import CLIP_DIR, DINO_DIR
from lyfind.matching import compare_colors, spoken
from lyfind.seed import sample_image


class JourneyTests(unittest.TestCase):
    setUp = http_test.HTTPTests.setUp
    tearDown = http_test.HTTPTests.tearDown
    call = http_test.HTTPTests.call
    login = http_test.HTTPTests.login

    def post(self, path, payload):
        code, response = self.call(path, payload)
        self.assertEqual(code, 200, response)
        return response["data"]

    def dashboard(self):
        return self.call("/api/dashboard")[1]["data"]

    def upload(self, kind, data, extension="png", claim_id=None):
        payload = dict(kind=kind, name="academic-fixture." + extension,
                       content=base64.b64encode(data).decode())
        if claim_id:
            payload["claim_id"] = claim_id
        return self.post("/api/uploads", payload)["id"]

    def report_and_invite(self, category, description, photo=None):
        self.login("student")
        details = dict(category=category, description=description, place="Library", color="Black", brand="Acme")
        payload = dict(details, date_lost=date.today().isoformat())
        if photo:
            payload["photo_id"] = self.upload("report_photo", photo, "jpg")
        report = self.post("/api/reports/lost", payload)
        self.login("admin")
        item = self.post("/api/items/receive", dict(
            details, date_found=date.today().isoformat(), private_details="A triangle etched underneath",
            photo_id=self.upload("item_photo", photo or sample_image(), "jpg" if photo else "png")))
        match = next(row for row in self.dashboard()["matches"]
                     if row["report_id"] == report["id"] and row["item_id"] == item["id"])
        self.assertEqual(match["status"], "suggested")
        self.post("/api/matches/decide", dict(match_id=match["id"], confirmed=True))
        self.login("student")
        owner = self.dashboard()
        invitation = next(row for row in owner["matches"] if row["id"] == match["id"])
        self.assertEqual(invitation["status"], "confirmed")
        self.assertNotIn("score_details", invitation)
        self.assertTrue(any("possible match" in note["message"] for note in owner["notifications"]))
        return report, item, match

    def claim(self, report, item, answer):
        return self.post("/api/claims/submit", dict(report_id=report["id"], item_id=item["id"],
                         consent=True, answers={"details": answer}))

    @unittest.skipUnless(CLIP_DIR.is_dir() and DINO_DIR.is_dir(), "local checkpoints are required")
    def test_a_phone_photo_uses_real_models_then_manual_handover(self):
        with patch.dict(os.environ, {"ENABLE_AI": "1"}):
            self.app.service.ai.attempted = False
            self.app.service.prepare_matching()
        self.assertEqual(self.app.service.ai.status()["method"], "dino_clip_ai")
        phone = (Path(__file__).parent / "fixtures/photos/phone-circle.jpg").read_bytes()
        report, item, match = self.report_and_invite("electronics", "Black phone with round rear camera", phone)
        self.assertEqual(match["method"], "dino_clip_ai")
        self.assertIsNotNone(match["score_details"]["signals"]["photo"])
        claim = self.claim(report, item, "There is a triangle etched underneath.")
        key = {"claim_id": claim["id"]}
        self.assertEqual(claim["status"], "step1_pending")
        self.login("admin")
        self.assertEqual(self.post("/api/claims/online", dict(key, passed=True))["status"], "step2_pending")
        self.post("/api/claims/consent", dict(key, in_person=True, purpose="Synthetic in-person verification"))
        self.assertEqual(self.post("/api/claims/in-person", dict(key, passed=True))["status"], "verified")
        evidence = {kind: self.upload(kind, sample_image(), claim_id=claim["id"])
                    for kind in ("claimant_photo", "id_photo", "signature")}
        self.assertEqual(self.post("/api/claims/approve", dict(key, **evidence))["status"], "approved")
        active = next(row for row in self.dashboard()["items"] if row["id"] == item["id"])
        self.assertEqual(active["status"], "under_verification")
        self.assertEqual(self.post("/api/claims/release", key)["status"], "released")
        self.assertNotEqual(self.call("/api/claims/release", key)[0], 200)
        self.login("student")
        dashboard = self.dashboard()
        self.assertEqual(next(row for row in dashboard["reports"] if row["id"] == report["id"])["status"], "closed")
        self.assertTrue(any("handed back" in row["message"] for row in dashboard["notifications"]))
        with self.db.connect() as conn:
            self.assertEqual(conn.execute("SELECT status FROM items WHERE id=?", (item["id"],)).fetchone()[0], "released")
            self.assertEqual(conn.execute("SELECT COUNT(*) FROM audit_logs WHERE action='ITEM_RELEASED'").fetchone()[0], 1)

    def test_b_wallet_without_owner_photo_and_c_staff_rejects_false_claim(self):
        report, item, match = self.report_and_invite("wallets", "Black card wallet with triangular etching")
        self.assertIsNone(report["photo_id"])
        self.assertEqual(match["method"], "typed_details")
        self.assertIsNone(match["score_details"]["signals"]["photo"])
        self.assertIsNone(match["score_details"]["signals"]["text_image"])
        claim = self.claim(report, item, "A blue fabric purse with a zip.")
        key = {"claim_id": claim["id"]}
        self.assertEqual(claim["status"], "step1_pending")
        self.assertEqual(self.call("/api/claims/approve", key)[0], 403)
        self.login("admin")
        self.assertNotEqual(self.call("/api/claims/approve", key)[0], 200)
        self.assertEqual(self.post("/api/claims/online", dict(key, passed=False, reason="The item details did not match."))["status"], "rejected")
        self.assertNotEqual(self.call("/api/claims/release", key)[0], 200)
        self.login("student")
        self.assertTrue(any("not approved" in row["message"] for row in self.dashboard()["notifications"]))
        with self.db.connect() as conn:
            self.assertEqual(conn.execute("SELECT status FROM items WHERE id=?", (item["id"],)).fetchone()[0], "available")

    def test_expired_post_requests_sign_in_but_missing_csrf_is_denied(self):
        self.login("student")
        with self.db.connect() as conn:
            conn.execute("UPDATE sessions SET expires=0")
        self.assertEqual(self.call("/api/reports/lost", {}, csrf=False)[0], 403)
        self.assertEqual(self.call("/api/reports/lost", {})[0], 401)

    def test_unknown_colors_and_brands_produce_no_positive_evidence(self):
        self.assertEqual(compare_colors("unknown", "unknown"), (None, "unknown"))
        self.assertEqual(compare_colors("navy", "blue"), (1.0, "same"))
        self.assertEqual(spoken({"description": "phone", "brand": "Unknown"}), "a photo of phone")
