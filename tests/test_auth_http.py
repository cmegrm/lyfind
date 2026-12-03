"""Boundary tests for the actual HTTP server and authentication lifecycle."""
import base64
from concurrent.futures import ThreadPoolExecutor
from datetime import date
import http.cookiejar
import json
import os
import sqlite3
import tempfile
import threading
import time
import unittest
import urllib.error
import urllib.request
from http.server import ThreadingHTTPServer
from pathlib import Path
from unittest.mock import patch

from lyfind.database import Database
from lyfind.seed import seed_demo, sample_image
from lyfind.web import Application, host_is_allowed, make_handler, probe_host


class HTTPTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        self.env = patch.dict(os.environ, {"MICROSOFT_TENANT_ID": "", "MICROSOFT_CLIENT_ID": "", "SMTP_HOST": "", "SMTP_FROM": "", "ENABLE_AI": "0"})
        self.env.start()
        self.db = Database(self.root / "test.sqlite3")
        self.db.initialize()
        seed_demo(self.db, self.root / "data" / "uploads")
        self.app = Application(self.db, self.root, demo_mode=True)
        self.server = ThreadingHTTPServer(("127.0.0.1", 0), make_handler(self.app))
        self.worker = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.worker.start()
        self.base = "http://127.0.0.1:" + str(self.server.server_port)
        self.jar = http.cookiejar.CookieJar()
        self.client = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(self.jar))
        self.csrf = self.call("/api/config")[1]["data"]["csrf_token"]

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()
        self.worker.join()
        self.env.stop()
        self.tmp.cleanup()

    def call(self, path, data=None, csrf=True, headers=None):
        request_headers = dict(headers or {})
        if data is not None:
            request_headers["Content-Type"] = "application/json"
            if csrf:
                request_headers["X-CSRF-Token"] = self.csrf
        request = urllib.request.Request(self.base + path, data=json.dumps(data).encode() if data is not None else None, headers=request_headers)
        try:
            response = self.client.open(request)
        except urllib.error.HTTPError as error:
            response = error
        with response:
            raw = response.read()
            return response.status, json.loads(raw) if "json" in response.headers.get("Content-Type", "") else raw

    def login(self, role):
        status, result = self.call("/api/auth/demo", {"role": role})
        self.assertEqual(status, 200, result)
        self.csrf = result["data"]["csrf_token"]
        return result

    def test_staff_has_operational_permissions_but_cannot_administer_accounts(self):
        from lyfind.users import DomainError, User

        status, signed = self.call("/api/auth/staff", {"email": "demo.staff@example.test", "password": "DemoOnly!2026"})
        self.assertEqual(status, 200)
        self.csrf = signed["data"]["csrf_token"]
        dashboard = self.call("/api/dashboard")[1]["data"]
        self.assertEqual(dashboard["user"]["role"], "staff")
        self.assertTrue(dashboard["items"])
        self.assertEqual(dashboard["staff"], [])
        self.assertEqual(dashboard["audit"], [])
        for key in ("people", "roster", "feedback"):
            self.assertNotIn(key, dashboard)
        for route, payload in (
            ("staff/save", {"action": "update", "role": "admin", "user_id": dashboard["user"]["id"]}),
            ("users/block", {"user_id": 1, "blocked": True}),
            ("users/password", {"user_id": 1}),
            ("roster/save", {"action": "toggle", "id": 1}),
            ("roster/import", {"csv": "email"}),
        ):
            with self.subTest(route=route):
                self.assertEqual(self.call(f"/api/{route}", payload)[0], 403)
        with self.db.connect() as conn:
            staff = User.from_row(conn.execute("SELECT * FROM users WHERE role='staff'").fetchone())
        with self.assertRaises(DomainError) as denied:
            self.app.service.manage_staff(staff, {"action": "create", "role": "admin"})
        self.assertEqual(denied.exception.status, 403)
        self.assertEqual(self.call("/api/items/export", {})[0], 200)
        item_id = dashboard["items"][0]["id"]
        self.assertEqual(self.call(f"/inventory/{item_id}/label")[0], 200)
        self.login("student")
        self.assertEqual(self.call(f"/inventory/{item_id}/label")[0], 403)
        self.login("admin")
        self.assertTrue(self.call("/api/dashboard")[1]["data"]["staff"])
        self.assertEqual(self.call("/api/staff/save", {"action": "update", "user_id": staff.id, "role": "staff"})[0], 200)

    def test_report_retry_is_atomic_scoped_and_rejects_changed_payload(self):
        self.login("student")
        payload = dict(category="other", description="Academic unique retry", place="Library",
                       date_lost=date.today().isoformat(), submission_id="a" * 32)
        with ThreadPoolExecutor(max_workers=2) as executor:
            replies = list(executor.map(lambda _: self.call("/api/reports/lost", payload), range(2)))
        self.assertEqual(replies[0], replies[1])
        self.assertEqual(replies[0][0], 200)
        self.assertEqual(self.call("/api/reports/lost", dict(payload, description="Edited details"))[0], 409)
        self.assertEqual(self.call("/api/reports/lost", dict(payload, submission_id="b" * 32))[0], 200)
        self.assertEqual(self.call("/api/reports/lost", dict(payload, submission_id="invalid"))[0], 400)
        self.login("professor")
        self.assertEqual(self.call("/api/reports/lost", payload)[0], 200)
        found = dict(category="other", description="Academic found retry", place="Library",
                     where_now="security", date_found=date.today().isoformat(), submission_id="a" * 32)
        self.assertEqual(self.call("/api/reports/found", found), self.call("/api/reports/found", found))
        with self.db.connect() as conn:
            self.assertEqual(conn.execute("SELECT COUNT(*) FROM lost_reports WHERE description=?", (payload["description"],)).fetchone()[0], 3)
            self.assertEqual(conn.execute("SELECT COUNT(*) FROM found_reports WHERE description=?", (found["description"],)).fetchone()[0], 1)

    def test_staff_intake_and_upload_retries_return_one_record_and_private_file(self):
        self.login("staff")
        photo = {"name": "private-test.png", "kind": "item_photo", "submission_id": "c" * 32,
                 "content": base64.b64encode(sample_image()).decode()}
        upload = self.call("/api/uploads", photo)
        self.assertEqual(upload[0], 200)
        self.assertEqual(self.call("/api/uploads", photo), upload)
        upload_id = upload[1]["data"]["id"]
        item = dict(category="electronics", description="Retry fixture intake", place="Library",
                    date_found=date.today().isoformat(), private_details="Marker for fixture",
                    photo_id=upload_id, submission_id="d" * 32)
        result = self.call("/api/items/receive", item)
        self.assertEqual(result[0], 200)
        self.assertEqual(self.call("/api/items/receive", item), result)
        with self.db.connect() as conn:
            self.assertEqual(conn.execute("SELECT COUNT(*) FROM uploads WHERE original_name='private-test.png'").fetchone()[0], 1)
            self.assertEqual(conn.execute("SELECT COUNT(*) FROM items WHERE photo_id=?", (upload_id,)).fetchone()[0], 1)
            photo_file = conn.execute("SELECT path FROM uploads WHERE id=?", (upload_id,)).fetchone()[0]
        self.assertEqual((self.app.upload_dir / photo_file).stat().st_mode & 0o077, 0)

    def test_claim_retry_and_rejection_reason_stays_on_private_claim(self):
        self.login("staff")
        claim = self.call("/api/dashboard")[1]["data"]["claims"][0]
        self.assertEqual(self.call("/api/claims/cancel", {"claim_id": claim["id"]})[0], 200)
        self.login("guest")
        payload = {"item_id": claim["item_id"], "report_id": claim["report_id"], "consent": True,
                   "answers": {"details": "Synthetic retry answer"}, "submission_id": "e" * 32}
        saved = self.call("/api/claims/submit", payload)
        self.assertEqual(saved[0], 200)
        self.assertEqual(self.call("/api/claims/submit", payload), saved)
        self.assertNotIn("answers", saved[1]["data"])
        new_id = saved[1]["data"]["id"]
        self.login("staff")
        reason = "Private fixture discrepancy"
        self.assertEqual(self.call("/api/claims/online", {"claim_id": new_id, "passed": False, "reason": reason})[0], 200)
        self.login("guest")
        overview = self.call("/api/dashboard")[1]["data"]
        self.assertEqual(next(row["reason"] for row in overview["claims"] if row["id"] == new_id), reason)
        self.assertTrue(any("not approved" in row["message"] for row in overview["notifications"]))
        self.assertFalse(any(reason in row["message"] for row in overview["notifications"]))
        with self.db.connect() as conn:
            self.assertEqual(conn.execute("SELECT COUNT(*) FROM claims WHERE id>?", (claim["id"],)).fetchone()[0], 1)
            self.assertIsNotNone(conn.execute("SELECT 1 FROM audit_logs WHERE action='CLAIM_REJECTED' AND detail NOT LIKE ?", (f"%{reason}%",)).fetchone())

    def test_staff_can_finish_handover_and_repeat_approval_and_release(self):
        self.login("staff")
        claim = self.call("/api/dashboard")[1]["data"]["claims"][0]
        data = {"claim_id": claim["id"]}
        self.assertEqual(self.call("/api/claims/online", dict(data, passed=True))[0], 200)
        self.assertEqual(self.call("/api/claims/consent", dict(data, in_person=True, purpose="Fictional pickup"))[0], 200)
        self.assertEqual(self.call("/api/claims/in-person", dict(data, passed=True))[0], 200)
        encoded = base64.b64encode(sample_image()).decode()
        evidence = {}
        for kind in ("claimant_photo", "id_photo", "signature"):
            status, reply = self.call("/api/uploads", dict(data, kind=kind, name="fixture.png", content=encoded))
            self.assertEqual(status, 200)
            evidence[kind] = reply["data"]["id"]
        payload = dict(data, **evidence, submission_id="f"*32)
        approved = self.call("/api/claims/approve", payload)
        self.assertEqual(approved[1]["data"]["status"], "approved")
        self.assertEqual(self.call("/api/claims/approve", payload), approved)
        payload = dict(data, submission_id="0"*32)
        released = self.call("/api/claims/release", payload)
        self.assertEqual(released[1]["data"]["status"], "released")
        self.assertEqual(self.call("/api/claims/release", payload), released)
        with self.db.connect() as conn:
            for event in ("CLAIM_APPROVED", "ITEM_RELEASED"):
                self.assertEqual(conn.execute("SELECT COUNT(*) FROM audit_logs WHERE action=?", (event,)).fetchone()[0], 1)

    def test_desk_hold_and_feedback_replay_without_duplicate_side_effects(self):
        self.login("staff")
        hold = dict(category="bags", description="Academic desk retry", place="Library",
                    date_lost=date.today().isoformat(), guest_email="visitor@example.org",
                    submission_id="1"*32)
        first = self.call("/api/reports/lost-for-guest", hold)
        second = self.call("/api/reports/lost-for-guest", hold)
        self.assertEqual((first[0], second[0]), (200, 200))
        self.assertEqual(first[1]["data"]["hold_id"], second[1]["data"]["hold_id"])
        with self.db.connect() as conn:
            self.assertEqual(conn.execute("SELECT COUNT(*) FROM desk_holds WHERE guest_email=?", (hold["guest_email"],)).fetchone()[0], 1)
            self.assertEqual(conn.execute("SELECT COUNT(*) FROM email_codes WHERE email=?", (hold["guest_email"],)).fetchone()[0], 1)
        self.login("student")
        feedback = {"message": "Academic feedback retry", "submission_id": "1"*32}
        first = self.call("/api/feedback", feedback)
        self.assertEqual(first[0], 200)
        self.assertEqual(self.call("/api/feedback", feedback), first)

    def test_session_cookie_and_csrf_rotate_on_login(self):
        token = next(iter(self.jar)).value
        csrf = self.csrf
        self.login("student")
        self.assertNotEqual(csrf, self.csrf)
        self.assertNotEqual(token, next(iter(self.jar)).value)
        self.assertEqual(self.call("/api/dashboard")[0], 200)

    def test_anonymous_dashboard_and_missing_csrf_denied(self):
        self.assertEqual(self.call("/api/dashboard")[0], 401)
        self.assertEqual(self.call("/api/auth/demo", {"role": "admin"}, csrf=False)[0], 403)

    def test_feedback_is_validated_saved_and_visible_only_to_staff(self):
        self.assertEqual(self.call("/api/feedback", {"message": "A suggestion"})[0], 401)
        self.login("student")
        for message in ("  ", "x" * 2001, ["not text"]):
            status, result = self.call("/api/feedback", {"message": message})
            self.assertEqual(status, 400)
            self.assertIn("message", result["fields"])

        status, result = self.call("/api/feedback", {"message": "  Make photo previews clearer.  "})
        self.assertEqual(status, 200)
        feedback_id = result["data"]["id"]
        self.assertNotIn("feedback", self.call("/api/dashboard")[1]["data"])

        self.login("admin")
        feedback = self.call("/api/dashboard")[1]["data"]["feedback"]
        self.assertEqual(feedback[0]["id"], feedback_id)
        self.assertEqual(feedback[0]["message"], "Make photo previews clearer.")

    def test_matching_judgment_is_staff_only_and_keeps_invitation_unchanged(self):
        self.login("admin")
        self.assertEqual(self.call("/api/matching/run", {})[0], 200)
        dashboard = self.call("/api/dashboard")[1]["data"]
        match = next(row for row in dashboard["matches"] if row["status"] == "suggested")
        action = {"match_id": match["id"], "revision": match["revision"], "judgment": "uncertain"}
        self.assertEqual(self.call("/api/matches/feedback", dict(action, revision="stale"))[0], 409)
        for judgment in ("same", "different", "uncertain"):
            self.assertEqual(self.call("/api/matches/feedback", dict(action, judgment=judgment))[0], 200)
        self.assertEqual(self.call("/api/matches/feedback", action)[0], 200)
        with self.db.connect() as conn:
            self.assertEqual(conn.execute("SELECT count(*) FROM audit_logs WHERE action='MATCH_FEEDBACK'").fetchone()[0], 3)
        updated = self.call("/api/dashboard")[1]["data"]
        row = next(row for row in updated["matches"] if row["id"] == match["id"])
        self.assertEqual(row["status"], "suggested")
        self.assertEqual(row["staff_feedback"]["judgment"], "uncertain")
        self.assertGreater(updated["matching_runs"][0]["candidates"], 0)
        with self.db.connect() as conn:
            saved = conn.execute("SELECT * FROM match_feedback").fetchone()
            self.assertEqual(saved["score"], match["score"])
            self.assertEqual(saved["scoring_version"], match["score_details"]["version"])
            self.assertTrue(saved["model"])
        self.login("student")
        self.assertEqual(self.call("/api/matches/feedback", action)[0], 403)
        self.assertNotIn("matching_runs", self.call("/api/dashboard")[1]["data"])

    def test_additional_inventory_photos_and_export_stay_staff_only(self):
        self.login("admin")
        content = base64.b64encode(sample_image()).decode()
        photos = [self.call("/api/uploads", {"name": f"view-{i}.png", "kind": "item_photo",
                                             "content": content})[1]["data"]["id"] for i in range(2)]
        payload = dict(category="electronics", description="Demo speaker", place="Library",
                       date_found=date.today().isoformat(), private_details="Staff-only serial",
                       photo_id=photos[0], extra_photo_ids=[photos[1]])
        self.assertEqual(self.call("/api/items/receive", dict(payload, extra_photo_ids=[photos[0]]))[0], 400)
        status, result = self.call("/api/items/receive", payload)
        self.assertEqual(status, 200, result)
        item_id = result["data"]["id"]
        self.assertEqual(self.call("/api/items/receive", payload)[0], 409)
        item = next(row for row in self.call("/api/dashboard")[1]["data"]["items"] if row["id"] == item_id)
        self.assertEqual(item["extra_photo_ids"], photos[1:])
        self.assertEqual(self.call(f"/api/files/{photos[1]}")[0], 200)
        export = self.call("/api/items/export", {})[1]["data"]["csv"]
        self.assertIn(f"{item_id},electronics,available", export)
        self.assertNotIn("Staff-only serial", export)
        self.assertNotIn("@", export)
        self.login("student")
        self.assertEqual(self.call(f"/api/files/{photos[1]}")[0], 403)
        self.assertEqual(self.call("/api/items/export", {})[0], 403)
        self.assertTrue(all("extra_photo_ids" not in row for row in self.call("/api/dashboard")[1]["data"]["recent_found"]))

    def test_claim_information_is_private_and_cancel_preserves_history(self):
        self.login("admin")
        claim = self.call("/api/dashboard")[1]["data"]["claims"][0]
        claim_id = claim["id"]
        payload = {"claim_id": claim_id}
        self.assertEqual(self.call("/api/claims/request-information", dict(payload, prompt="Describe the clasp."))[0], 200)
        self.assertNotEqual(self.call("/api/claims/online", dict(payload, passed=True))[0], 200)
        staff = self.call("/api/dashboard")[1]["data"]["claims"][0]
        self.assertEqual(staff["status"], "information_required")
        request_id = staff["information_requests"][0]["id"]
        reply = dict(payload, response="A round brass clasp.", request_id=request_id)
        self.login("student")
        self.assertEqual(self.call("/api/claims/respond", reply)[0], 403)
        self.assertEqual(self.call("/api/claims/cancel", payload)[0], 403)
        self.login("guest")
        self.assertEqual(self.call("/api/claims/respond", dict(reply, request_id=request_id + 1))[0], 409)
        self.assertEqual(self.call("/api/claims/respond", reply)[0], 200)
        self.assertEqual(self.call("/api/claims/respond", reply)[0], 409)
        self.assertEqual(self.call("/api/claims/cancel", payload)[0], 200)
        record = self.call("/api/dashboard")[1]["data"]["claims"][0]
        self.assertEqual(record["status"], "canceled")
        self.assertEqual(record["information_requests"][0]["response"], reply["response"])
        self.assertIsNone(record["released_at"])
        with self.db.connect() as conn:
            self.assertEqual(conn.execute("SELECT status FROM items WHERE id=?", (claim["item_id"],)).fetchone()[0], "available")

    def test_owner_photo_limit_duplicates_and_file_access(self):
        import struct
        def picture(marker):
            return sample_image() + struct.pack(">I", marker)

        self.login("student")
        ids = []
        for marker in (1, 2, 2):
            status, result = self.call("/api/uploads", {"name": "photo.png", "kind": "report_photo",
                                       "content": base64.b64encode(picture(marker)).decode()})
            self.assertEqual(status, 200, result)
            ids.append(result["data"]["id"])
        payload = dict(category="electronics", description="Owner's demo camera",
                       place="Library", date_lost=date.today().isoformat(), photo_id=ids[0])
        with patch.dict(os.environ, {"LOST_EXTRA_PHOTO_LIMIT": "1"}):
            self.assertEqual(self.call("/api/config")[1]["data"]["lost_extra_photo_limit"], 1)
            self.assertEqual(self.call("/api/reports/lost", dict(payload, extra_photo_ids=ids[1:]))[0], 400)
        self.assertEqual(self.call("/api/reports/lost", dict(payload, extra_photo_ids=ids[1:]))[0], 400)
        status, result = self.call("/api/reports/lost", dict(payload, extra_photo_ids=ids[1:2]))
        self.assertEqual(status, 200, result)
        report_id = result["data"]["id"]
        report = next(r for r in self.call("/api/dashboard")[1]["data"]["reports"] if r["id"] == report_id)
        self.assertEqual(report["extra_photo_ids"], ids[1:2])
        self.assertEqual(self.call(f"/api/files/{ids[1]}")[0], 200)
        self.login("professor")
        self.assertEqual(self.call(f"/api/files/{ids[1]}")[0], 403)

    def test_qr_inventory_label_requires_staff_and_encodes_only_reference(self):
        import importlib.util
        import io

        if not all(importlib.util.find_spec(name) for name in ("segno", "zxingcpp", "PIL")):
            self.skipTest("QR encoder, decoder and Pillow required for round-trip test.")
        from PIL import Image
        import zxingcpp

        self.login("admin")
        item = self.call("/api/dashboard")[1]["data"]["items"][0]
        path = f"/inventory/{item['id']}"
        self.assertEqual(self.call(path + "/label")[0], 200)
        status, png = self.call(path + "/qr.png")
        self.assertEqual(status, 200)
        decoded = zxingcpp.read_barcode(Image.open(io.BytesIO(png)))
        self.assertEqual(decoded.text, self.base + path)
        self.login("student")
        self.assertEqual(self.call(path)[0], 403)
        self.assertEqual(self.call(path + "/qr.png")[0], 403)

    def test_receiving_uses_configured_holding_period_and_rejects_fractional_days(self):
        self.login("admin")
        with patch.dict(os.environ, {"UNCLAIMED_DAYS": "18"}):
            config = self.call("/api/config")[1]["data"]
            self.assertEqual(config["default_holding_days"], 18)
            content = base64.b64encode(sample_image()).decode()
            picture = self.call("/api/uploads", {"name": "photo.png", "kind": "item_photo", "content": content})[1]["data"]
            payload = dict(category="electronics", description="Demo clock", place="Library",
                           date_found=date.today().isoformat(), private_details="Small scratch",
                           photo_id=picture["id"])
            for days in (0, 31, 340, 18.5, True, "", "1.5"):
                with self.subTest(days=days):
                    status, invalid = self.call("/api/items/receive", dict(payload, unclaimed_after_days=days))
                    self.assertEqual(status, 400)
                    self.assertIn("unclaimed_after_days", invalid["fields"])
            status, received = self.call("/api/items/receive", payload)
            self.assertEqual(status, 200, received)
            self.assertEqual(received["data"]["unclaimed_after_days"], 18)

    def test_locked_database_returns_a_retryable_error(self):
        with patch.object(self.app, "handle", side_effect=sqlite3.OperationalError("database is locked")):
            status, result = self.call("/api/dashboard")
        self.assertEqual(status, 503)
        self.assertIn("try again", result["error"])

    def test_uploaded_image_remains_accessible_after_storage_moves(self):
        self.login('student')
        raw=sample_image()
        status,result=self.call('/api/uploads',{'kind':'report_photo','name':'sample.png','content':base64.b64encode(raw).decode()})
        self.assertEqual(status,200,result)
        file_id=result['data']['id']
        with self.db.connect() as conn:
            row=dict(conn.execute('SELECT * FROM uploads WHERE id=?',(file_id,)).fetchone())
        self.assertFalse(Path(row['path']).is_absolute())
        old=self.app.upload_dir/row['path']
        moved=self.root/'relocated-uploads';moved.mkdir()
        (moved/old.name).write_bytes(old.read_bytes());old.unlink()
        # Also exercise compatibility with an old absolute record.
        with self.db.connect() as conn:conn.execute('UPDATE uploads SET path=? WHERE id=?',(str(old),file_id))
        self.app.upload_dir=moved;self.app.service.upload_dir=moved
        status,result=self.call('/api/files/'+str(file_id))
        self.assertEqual(status,200)
        self.assertEqual(result,raw)

    def test_cross_origin_action_denied(self):
        status, _ = self.call("/api/auth/demo", {"role": "admin"}, headers={"Origin": "https://another.example"})
        self.assertEqual(status, 403)

    def test_file_access_and_image_validation(self):
        self.login("student")
        self.assertEqual(self.call("/api/files/1")[0], 403)
        bad = {"kind": "report_photo", "name": "image.png", "content": base64.b64encode(b"<script>alert(1)</script>").decode()}
        self.assertEqual(self.call("/api/uploads", bad)[0], 400)
        bad["content"] = base64.b64encode(sample_image()).decode()
        status, result = self.call("/api/uploads", bad)
        self.assertEqual(status, 200, result)
        file_id = result["data"]["id"]
        self.assertEqual(self.call(f"/api/files/{file_id}")[0], 200)
        self.login("guest")
        self.assertEqual(self.call(f"/api/files/{file_id}")[0], 403)

    def test_live_mode_disables_demo_and_known_demo_password(self):
        self.app.demo_mode = self.app.auth.demo_mode = False
        self.assertEqual(self.call("/api/auth/demo", {"role": "admin"})[0], 404)
        status, result = self.call("/api/auth/staff", {"email": "demo.admin@example.test", "password": "DemoOnly!2026"})
        self.assertEqual(status, 401, result)
        self.assertEqual(self.call("/api/auth/school/request", {"email": "new@lpu.edu.ph"})[0], 503)
        self.assertEqual(self.call("/api/auth/register", {"name": "Sam", "email": "sam@example.org", "password": "a-long-password"})[0], 503)

    def test_logout_invalidates_session(self):
        self.login("admin")
        self.assertEqual(self.call("/api/logout", {})[0], 200)
        self.assertEqual(self.call("/api/dashboard")[0], 401)

    def test_disabled_staff_loses_existing_session(self):
        result = self.login("admin")
        with self.db.connect() as conn:
            conn.execute("UPDATE users SET active=0 WHERE id=?", (result["data"]["user"]["id"],))
        self.assertEqual(self.call("/api/dashboard")[0], 401)

    def test_email_and_password_sign_in_for_every_role(self):
        for role in ("admin", "student", "professor", "guest"):
            status, result = self.call("/api/auth/login", {"email": f"demo.{role}@example.test", "password": "DemoOnly!2026"})
            self.assertEqual(status, 200, result)
            self.assertEqual(result["data"]["user"]["role"], role)
            self.csrf = result["data"]["csrf_token"]
            self.assertEqual(self.call("/api/dashboard")[0], 200)

    def test_wrong_password_is_refused_and_locks_after_five_tries(self):
        bad = {"email": "demo.student@example.test", "password": "not-the-password"}
        for _ in range(5):
            status, result = self.call("/api/auth/login", bad)
            self.assertEqual(status, 401)
            self.assertIn("not right", result["error"])
        good = {"email": "demo.student@example.test", "password": "DemoOnly!2026"}
        self.assertEqual(self.call("/api/auth/login", good)[0], 401)

    def test_account_without_a_password_cannot_sign_in(self):
        with self.db.connect() as conn:
            conn.execute("INSERT INTO users(first_name,email,role,password_hash) VALUES('No Password','nopass@example.org','guest','')")
        self.assertEqual(self.call("/api/auth/login", {"email": "nopass@example.org", "password": ""})[0], 401)

    def test_register_needs_the_email_code_before_the_account_works(self):
        status, result = self.call("/api/auth/register", {"email": "Jamie@Example.org"})
        self.assertEqual(status, 200, result)
        self._code = result["data"]["demo_code"]
        self.assertEqual(self.call("/api/auth/login", {"email": "jamie@example.org", "password": "a-long-password"})[0], 401)
        status, checked = self.call("/api/auth/register/verify", {"email": "jamie@example.org", "code": self._code})
        self.assertEqual(status, 200, checked)
        self.assertNotIn("user", checked["data"])
        status, result = self.call("/api/auth/register/finish", {
            "email": "jamie@example.org", "setup_token": checked["data"]["setup_token"],
            "first_name": "Jamie", "last_name": "Lee", "password": "a-long-password", "confirm": "a-long-password",
        })
        self.assertEqual(status, 200, result)
        self.assertEqual(result["data"]["user"]["role"], "guest")
        self.csrf = result["data"]["csrf_token"]
        self.assertEqual(self.call("/api/matching/run", {})[0], 403)
        self.call("/api/logout", {})
        self.csrf = self.call("/api/config")[1]["data"]["csrf_token"]
        status, result = self.call("/api/auth/login", {"email": "jamie@example.org", "password": "a-long-password"})
        self.assertEqual(status, 200, result)

    def test_register_rejects_weak_duplicate_and_university_emails(self):
        self.assertEqual(self.call("/api/auth/register", {"email": "not-an-email"})[0], 400)
        self.assertEqual(self.call("/api/auth/register", {"email": "demo.admin@example.test"})[0], 400)
        self.assertEqual(self.call("/api/auth/register", {"email": "pupil@lpu.edu.ph"})[0], 400)
        status, started = self.call("/api/auth/register", {"email": "sam@example.org"})
        self.assertEqual(status, 200, started)
        status, checked = self.call("/api/auth/register/verify", {"email": "sam@example.org", "code": started["data"]["demo_code"]})
        status, missing = self.call("/api/auth/register/finish", {
            "email": "sam@example.org", "setup_token": checked["data"]["setup_token"],
            "first_name": "Sam", "last_name": "   ", "name": "Sam Lee",
            "password": "a-long-password", "confirm": "a-long-password",
        })
        self.assertEqual(status, 400, missing)
        self.assertIn("last_name", missing["fields"])
        status, weak = self.call("/api/auth/register/finish", {
            "email": "sam@example.org", "setup_token": checked["data"]["setup_token"],
            "first_name": "", "last_name": "Lee", "password": "short", "confirm": "short",
        })
        self.assertEqual(status, 400)
        self.assertIn("first_name", weak["fields"])
        self.assertIn("password", weak["fields"])
        status, result = self.call("/api/auth/register/finish", {
            "email": "sam@example.org", "setup_token": checked["data"]["setup_token"],
            "first_name": "Sam", "last_name": "Lee", "password": "a-long-password", "confirm": "a-long-password",
        })
        self.assertEqual(status, 200, result)
        self.csrf = result["data"]["csrf_token"]
        self.assertEqual(self.call("/api/auth/register", {"email": "sam@example.org"})[0], 400)


    def test_photos_are_served_and_other_paths_are_not(self):
        (self.root / "static" / "assets").mkdir(parents=True)
        (self.root / "static" / "assets" / "hero.jpg").write_bytes(b"\xff\xd8\xff test photo")
        status, raw = self.call("/assets/hero.jpg")
        self.assertEqual(status, 200)
        self.assertTrue(raw.startswith(b"\xff\xd8"))
        self.assertEqual(self.call("/assets/missing.jpg")[0], 404)
        self.assertEqual(self.call("/assets/..%2Fapp.py")[0], 404)


class LanHostTests(unittest.TestCase):
    def test_localhost_bind_rejects_lan_and_public_names(self):
        self.assertTrue(host_is_allowed("127.0.0.1:8765", "127.0.0.1"))
        self.assertTrue(host_is_allowed("localhost:8765", "127.0.0.1"))
        self.assertFalse(host_is_allowed("192.168.1.8:8765", "127.0.0.1"))
        self.assertFalse(host_is_allowed("evil.example:8765", "127.0.0.1"))

    def test_all_interfaces_allows_private_lan_not_the_public_internet(self):
        self.assertTrue(host_is_allowed("192.168.1.8:8765", "0.0.0.0"))
        self.assertTrue(host_is_allowed("10.2.3.4:8765", "0.0.0.0"))
        self.assertTrue(host_is_allowed("172.16.0.9:8765", "0.0.0.0"))
        self.assertTrue(host_is_allowed("127.0.0.1:8765", "0.0.0.0"))
        self.assertTrue(host_is_allowed("[::1]:8765", "::"))
        self.assertFalse(host_is_allowed("evil.example:8765", "0.0.0.0"))
        self.assertFalse(host_is_allowed("8.8.8.8:8765", "0.0.0.0"))
        self.assertEqual(probe_host("0.0.0.0"), "127.0.0.1")
        self.assertEqual(probe_host("127.0.0.1"), "127.0.0.1")

    def test_lan_browser_can_sign_in_with_matching_origin(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        root = Path(tmp.name)
        env = patch.dict(os.environ, {"MICROSOFT_TENANT_ID": "", "MICROSOFT_CLIENT_ID": "", "SMTP_HOST": "", "SMTP_FROM": "", "ENABLE_AI": "0"})
        env.start()
        self.addCleanup(env.stop)
        db = Database(root / "test.sqlite3")
        db.initialize()
        seed_demo(db, root / "data" / "uploads")
        app = Application(db, root, demo_mode=True)
        server = ThreadingHTTPServer(("0.0.0.0", 0), make_handler(app))
        worker = threading.Thread(target=server.serve_forever, daemon=True)
        worker.start()
        self.addCleanup(lambda: (server.shutdown(), server.server_close(), worker.join()))
        port = server.server_port
        lan_host = "192.168.50.10:%s" % port
        origin = "http://%s" % lan_host
        jar = http.cookiejar.CookieJar()
        client = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))

        def call(path, data=None, extra=None, csrf=True):
            headers = {"Host": lan_host, **(extra or {})}
            if data is not None:
                headers["Content-Type"] = "application/json"
                if csrf:
                    headers["X-CSRF-Token"] = csrf_token
            request = urllib.request.Request(
                "http://127.0.0.1:%s%s" % (port, path),
                data=json.dumps(data).encode() if data is not None else None,
                headers=headers,
            )
            try:
                response = client.open(request)
            except urllib.error.HTTPError as error:
                response = error
            raw = response.read()
            body = json.loads(raw) if "json" in response.headers.get("Content-Type", "") else raw
            return response.status, body

        status, config = call("/api/config")
        self.assertEqual(status, 200, config)
        csrf_token = config["data"]["csrf_token"]
        status, result = call("/api/auth/demo", {"role": "student"}, extra={"Origin": origin})
        self.assertEqual(status, 200, result)
        csrf_token = result["data"]["csrf_token"]
        self.assertEqual(call("/api/dashboard", extra={"Origin": origin})[0], 200)
        status, _ = call("/api/auth/demo", {"role": "admin"}, extra={"Origin": "https://another.example"})
        self.assertEqual(status, 403)
        request = urllib.request.Request("http://127.0.0.1:%s/api/health" % port, headers={"Host": "evil.example:%s" % port})
        try:
            client.open(request)
            denied = 200
        except urllib.error.HTTPError as error:
            denied = error.status
        self.assertEqual(denied, 403)


if __name__ == "__main__":
    unittest.main()
