"""People can change their name parts and phone. Accounts cannot be deleted in the app."""
import http.cookiejar
import json
import sys
import unittest
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import test_auth_http as http_base


class AccountTests(unittest.TestCase):
    setUp = http_base.HTTPTests.setUp
    tearDown = http_base.HTTPTests.tearDown
    call = http_base.HTTPTests.call
    login = http_base.HTTPTests.login

    def test_student_can_save_name_parts_phone_and_number(self):
        self.login("student")
        status, result = self.call("/api/account/save", {
            "first_name": "Maria", "middle_name": "Santos", "last_name": "Reyes", "suffix": "",
            "phone": "0917 555 0100", "student_number": "2025-2-00001"})
        self.assertEqual(status, 200, result)
        person = result["data"]["user"]
        self.assertEqual(person["name"], "Maria Santos Reyes")
        self.assertEqual(person["first_name"], "Maria")
        self.assertEqual(person["last_name"], "Reyes")
        self.assertEqual(person["phone"], "0917 555 0100")
        self.assertEqual(self.call("/api/dashboard")[1]["data"]["user"]["first_name"], "Maria")

    def test_short_name_and_bad_phone_are_refused(self):
        self.login("guest")
        self.assertEqual(self.call("/api/account/save", {"first_name": "A", "last_name": "Rivera", "phone": ""})[0], 400)
        self.assertEqual(self.call("/api/account/save", {"first_name": "Alex", "last_name": "Rivera", "phone": "123"})[0], 400)

    def test_there_is_no_delete_account_route(self):
        self.login("guest")
        self.assertEqual(self.call("/api/account/delete", {"confirm_email": "demo.guest@example.test"})[0], 404)

    def test_admin_can_change_password_for_each_account_role(self):
        self.login("admin")
        dashboard = self.call("/api/dashboard")[1]["data"]
        accounts = {person["role"]: person for person in dashboard["people"] + dashboard["staff"]}
        old = "DemoOnly!2026"
        new = "officekey1"
        for role in ("student", "professor", "guest", "staff", "admin"):
            with self.subTest(role=role):
                account = accounts[role]
                login_path = "/api/auth/staff" if role in ("staff", "admin") else "/api/auth/login"
                self.client = urllib.request.build_opener(
                    urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
                self.csrf = self.call("/api/config")[1]["data"]["csrf_token"]
                self.login(role)
                target_client = self.client
                self.client = urllib.request.build_opener(
                    urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
                self.csrf = self.call("/api/config")[1]["data"]["csrf_token"]
                self.login("admin")
                payload = {"user_id": account["id"], "password": new, "confirm": new, "verified_identity": True}
                status, result = self.call("/api/users/password", payload)
                self.assertEqual(status, 200, result)
                self.assertEqual(result["data"], {"ok": True})
                with self.db.connect() as conn:
                    self.assertEqual(conn.execute("SELECT count(*) FROM sessions WHERE user_id=?", (account["id"],)).fetchone()[0], 0)
                    entry = conn.execute("SELECT detail FROM audit_logs WHERE action='PASSWORD_SET' ORDER BY id DESC LIMIT 1").fetchone()
                self.assertIn(f"account {account['id']} ({role})", entry["detail"])
                self.assertNotIn(new, entry["detail"])
                self.client = target_client
                self.assertIsNone(self.call("/api/session")[1]["data"]["user"])
                self.csrf = self.call("/api/config")[1]["data"]["csrf_token"]
                self.assertEqual(self.call(login_path, {"email": account["email"], "password": old})[0], 401)
                status, signed = self.call(login_path, {"email": account["email"], "password": new})
                self.assertEqual(status, 200, signed)
                self.assertNotIn(new, json.dumps(signed))

    def test_admin_password_change_requires_identity_confirmation_and_valid_password(self):
        self.login("admin")
        guest = next(person for person in self.call("/api/dashboard")[1]["data"]["people"] if person["role"] == "guest")
        payload = {"user_id": guest["id"], "password": "officekey1", "confirm": "officekey1"}
        for changes, field in (
            ({}, "verified_identity"),
            ({"verified_identity": "false"}, "verified_identity"),
            ({"verified_identity": True, "password": "short1a"}, "password"),
            ({"verified_identity": True, "confirm": "mismatch"}, "confirm"),
        ):
            status, result = self.call("/api/users/password", {**payload, **changes})
            self.assertEqual(status, 400, result)
            self.assertIn(field, result["fields"])
        for role in ("staff", "student"):
            self.login(role)
            self.assertEqual(self.call("/api/users/password", {**payload, "verified_identity": True})[0], 403)

    def test_admin_profile_corrections_preserve_access_and_skip_unchanged_saves(self):
        self.login("admin")
        people = self.call("/api/dashboard")[1]["data"]["people"]
        for role in ("student", "professor", "guest"):
            person = next(row for row in people if row["role"] == role)
            with self.db.connect() as conn:
                before = dict(conn.execute("SELECT * FROM users WHERE id=?", (person["id"],)).fetchone())
            payload = dict(user_id=person["id"], first_name="morgan", middle_name="", last_name="reyes",
                           suffix="", phone="0917 555 0123", student_number=person["student_number"])
            self.assertEqual(self.call("/api/users/profile", payload), (200, {"ok": True, "data": {"changed": True}}))
            self.assertEqual(self.call("/api/users/profile", payload), (200, {"ok": True, "data": {"changed": False}}))
            with self.db.connect() as conn:
                after = dict(conn.execute("SELECT * FROM users WHERE id=?", (person["id"],)).fetchone())
                count = conn.execute("SELECT COUNT(*) FROM audit_logs WHERE action='ACCOUNT_PROFILE_UPDATED'").fetchone()[0]
            self.assertEqual(after["first_name"], "Morgan")
            self.assertEqual(after["phone"], payload["phone"])
            for key in ("email", "role", "active", "blocked", "password_hash", "email_verified"):
                self.assertEqual(after[key], before[key])
        self.assertEqual(count, 3)

    def test_admin_member_actions_enforce_permissions_and_validation(self):
        self.login("admin")
        dashboard = self.call("/api/dashboard")[1]["data"]
        person = dashboard["people"][0]
        payload = dict(user_id=person["id"], first_name=person["first_name"], last_name=person["last_name"],
                       phone=person["phone"], student_number=person["student_number"])
        for role in ("staff", "student", "professor", "guest"):
            self.login(role)
            self.assertEqual(self.call("/api/users/profile", payload)[0], 403)
            self.assertEqual(self.call("/api/users/sessions/end", {"user_id": person["id"], "confirmed": True})[0], 403)
        self.login("admin")
        for field in ("role", "email", "active", "blocked", "password"):
            self.assertEqual(self.call("/api/users/profile", {**payload, field: "changed"})[0], 400)
        self.assertEqual(self.call("/api/users/profile", {**payload, "phone": "123"})[0], 400)
        self.assertEqual(self.call("/api/users/profile", {**payload, "user_id": 999999})[0], 404)
        self.assertEqual(self.call("/api/users/profile", {**payload, "user_id": dashboard["staff"][0]["id"]})[0], 403)
        for confirmed in (False, "true", None):
            self.assertEqual(self.call("/api/users/sessions/end", {"user_id": person["id"], "confirmed": confirmed})[0], 400)
        self.assertEqual(self.call("/api/users/sessions/end", {"user_id": dashboard["staff"][0]["id"], "confirmed": True})[0], 403)
        self.assertEqual(self.call("/api/users/sessions/end", {"user_id": 999999, "confirmed": True})[0], 404)

    def test_end_sessions_only_signs_out_the_selected_member(self):
        self.login("guest")
        guest_client = self.client
        guest = self.call("/api/session")[1]["data"]["user"]
        self.client = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
        self.csrf = self.call("/api/config")[1]["data"]["csrf_token"]
        self.login("guest")
        self.client = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
        self.csrf = self.call("/api/config")[1]["data"]["csrf_token"]
        self.login("admin")
        before = next(row for row in self.call("/api/dashboard")[1]["data"]["people"] if row["id"] == guest["id"])
        self.assertEqual(before["active_sessions"], 2)
        status, result = self.call("/api/users/sessions/end", {"user_id": guest["id"], "confirmed": True})
        self.assertEqual(status, 200, result)
        self.assertEqual(result["data"]["ended"], 2)
        after = next(row for row in self.call("/api/dashboard")[1]["data"]["people"] if row["id"] == guest["id"])
        self.assertEqual(after["active_sessions"], 0)
        self.assertEqual((after["reports"], after["claims"], after["blocked"]), (before["reports"], before["claims"], before["blocked"]))
        self.client = guest_client
        self.assertIsNone(self.call("/api/session")[1]["data"]["user"])
        self.csrf = self.call("/api/config")[1]["data"]["csrf_token"]
        self.assertEqual(self.call("/api/auth/login", {"email": guest["email"], "password": "DemoOnly!2026"})[0], 200)


if __name__ == "__main__":
    unittest.main()
