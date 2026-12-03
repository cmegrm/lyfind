"""Lost and found reports, guest desk reports, and staff review."""
from hashlib import sha256
import os

from lyfind.submissions import Submission
from lyfind.storage import resolve_upload
from lyfind.users import DomainError, User

from .base import AuditLog, FOUND_NOW, TIMES, WorkflowBase


def lost_extra_photo_limit():
    try:
        return max(0, min(3, int(os.getenv("LOST_EXTRA_PHOTO_LIMIT", "3"))))
    except ValueError:
        return 3


class ReportService(WorkflowBase):
    """Lost and found reports, guest desk reports, and staff review."""

    def create_lost_report(self, user, data):
        user = self._guard(user, "report_lost")
        values = self._lost_details(data)
        selected = data.get("extra_photo_ids", [])
        limit = lost_extra_photo_limit()
        if not isinstance(selected, list) or len(selected) > limit:
            raise DomainError(f"Choose up to {limit} additional photos.", field="extra_photos")
        with self._tx() as conn:
            submission = Submission(conn, user, "lost_report", data)
            if submission.result is not None:
                return submission.result
            self._daily_cap(conn, user, "lost")
            values["photo_id"] = self._photo(conn, user, data.get("photo_id"), "report_photo")
            extra = [self._photo(conn, user, value, "report_photo", required=True) for value in selected]
            if extra and values["photo_id"] is None:
                values["photo_id"] = extra.pop(0)
            ids = ([values["photo_id"]] if values["photo_id"] else []) + extra
            if len(set(ids)) != len(ids):
                raise DomainError("Choose a different photo for each view.", field="extra_photos")
            if extra and self.upload_dir:
                hashes = {sha256(resolve_upload(self.upload_dir, self._row(conn, "uploads", photo)["path"],
                                                must_exist=True).read_bytes()).digest() for photo in ids}
                if len(hashes) != len(ids):
                    raise DomainError("These files contain the same photo. Remove the duplicate.", field="extra_photos")
            values["flagged"] = int(user.role == "guest")  # a guest's report waits for a staff check
            keys = list(values)
            cursor = conn.execute(f"INSERT INTO lost_reports(owner_id,{','.join(keys)}) VALUES({','.join('?' for _ in range(len(keys)+1))})",
                                  (user.id, *[values[k] for k in keys]))
            result = self._row(conn, "lost_reports", cursor.lastrowid)
            conn.executemany("INSERT INTO lost_report_photos(report_id,upload_id,position) VALUES(?,?,?)",
                             ((result["id"], photo, position) for position, photo in enumerate(extra, 1)))
            AuditLog(conn).record(user, "LOST_REPORT_CREATED", f"Report {result['id']}")
            self._run_matching(conn)
            return submission.save(result, "id", "status")

    def _lost_details(self, data):
        values = {key: self._text(data, key, key in {"category", "description", "place"})
                  for key in ("category", "description", "color", "brand", "place", "identifying_marks")}
        values["category"] = self._category(values["category"])
        values["brand"] = self._brand(data)
        values["date_lost"] = self._date(data, "date_lost")
        values["time_lost"] = self._time(data, "time_lost")
        return values

    def _time(self, data, field):
        value = self._text(data, field, required=False, maximum=20)
        if value and value not in TIMES:
            raise DomainError("Choose a time of day from the list.")
        return value

    def _save_guest_lost(self, conn, staff, owner, values):
        self._daily_cap(conn, owner, "lost")
        values = dict(values)
        values["flagged"] = 0
        keys = list(values)
        cursor = conn.execute(
            f"INSERT INTO lost_reports(owner_id,{','.join(keys)}) VALUES({','.join('?' for _ in range(len(keys)+1))})",
            (owner.id, *[values[k] for k in keys]))
        result = self._row(conn, "lost_reports", cursor.lastrowid)
        AuditLog(conn).record(staff, "LOST_REPORT_CREATED", f"Report {result['id']} for guest {owner.email}")
        self._notify(conn, owner.id, "CSA saved a lost report for you at the desk.", result["id"])
        return result

    def create_lost_report_for_guest(self, staff, data, auth=None, ip="local"):
        """Save a desk report onto a Guest account. A new visitor gets a sign-up code, and the report waits until they finish."""
        staff = self._guard(staff, "moderate")
        raw_email = self._text(data, "guest_email").strip().lower()
        if auth is not None:
            email, problems = auth._guest_email(raw_email)
            if problems:
                raise DomainError(next(iter(problems.values())), 400, fields=problems)
        else:
            email = raw_email
            if "@" not in email or email.startswith("@") or email.endswith("@"):
                raise DomainError("Enter the guest’s personal email.", field="guest_email")
        values = self._lost_details(data)
        with self._tx() as conn:
            submission = Submission(conn, staff, "guest_report", data)
            if submission.result is not None:
                if submission.result.get("status") == "waiting":
                    return {**submission.result, "email": email, "code_sent": False}
                return submission.result
            values["photo_id"] = self._photo(conn, staff, data.get("photo_id"), "report_photo")
            row = conn.execute("SELECT * FROM users WHERE lower(email)=?", (email,)).fetchone()
            if row is not None:
                if row["role"] != "guest":
                    raise DomainError("That email already has an account. A desk report can only be saved for a Guest account.", field="guest_email")
                owner = User.from_row(row)
                if owner.blocked or not owner.active:
                    raise DomainError("That guest account cannot take a new report.", field="guest_email")
                result = self._save_guest_lost(conn, staff, owner, values)
                self._run_matching(conn)
                return submission.save(result, "id", "status")
            if auth is None:
                raise DomainError("No guest account uses that email. Ask them to sign up as Guest first, then file this report.", field="guest_email")
            conn.execute("UPDATE desk_holds SET status='dropped' WHERE lower(guest_email)=? AND status='waiting'", (email,))
            cursor = conn.execute(
                "INSERT INTO desk_holds(staff_id,guest_email,category,description,color,brand,place,date_lost,time_lost,identifying_marks,photo_id) VALUES(?,?,?,?,?,?,?,?,?,?,?)",
                (staff.id, email, values["category"], values["description"], values["color"], values["brand"],
                 values["place"], values["date_lost"], values["time_lost"], values["identifying_marks"], values["photo_id"]))
            hold_id = cursor.lastrowid
            AuditLog(conn).record(staff, "DESK_REPORT_HELD", f"Desk hold {hold_id}; waiting for guest sign-up")
            submission.save({"status": "waiting", "hold_id": hold_id}, "status", "hold_id")
        code_sent = True
        try:
            auth.register(email, ip)
        except DomainError as error:
            if error.status == 429 and "before asking for another code" in str(error):
                code_sent = False
            elif "already exists" in str(error):
                self._drop_hold(hold_id, submission)
                return self.create_lost_report_for_guest(staff, data, auth, ip)
            else:
                self._drop_hold(hold_id, submission)
                raise
        return {"status": "waiting", "hold_id": hold_id, "email": email, "code_sent": code_sent}

    def _drop_hold(self, hold_id, submission):
        with self._tx() as conn:
            result = conn.execute("UPDATE desk_holds SET status='dropped' WHERE id=? AND status='waiting'", (hold_id,))
            if result.rowcount:
                submission.forget(conn)

    def claim_desk_holds(self, user):
        """Attach waiting desk reports once the visitor has a real Guest account. Sign-up still succeeds if this cannot."""
        if getattr(user, "role", None) != "guest" or not getattr(user, "email", None):
            return 0
        try:
            with self._tx() as conn:
                holds = conn.execute(
                    "SELECT * FROM desk_holds WHERE lower(guest_email)=? AND status='waiting' ORDER BY id",
                    (user.email.strip().lower(),)).fetchall()
                saved = 0
                for hold in holds:
                    staff_row = conn.execute("SELECT * FROM users WHERE id=?", (hold["staff_id"],)).fetchone()
                    if staff_row is None:
                        conn.execute("UPDATE desk_holds SET status='dropped' WHERE id=?", (hold["id"],))
                        continue
                    staff = User.from_row(staff_row)
                    values = {key: hold[key] for key in ("category", "description", "color", "brand", "place", "date_lost", "time_lost", "identifying_marks")}
                    try:
                        values["photo_id"] = self._photo(conn, staff, hold["photo_id"], "report_photo")
                    except DomainError:
                        values["photo_id"] = None
                    try:
                        result = self._save_guest_lost(conn, staff, user, values)
                    except DomainError:
                        continue
                    conn.execute("UPDATE desk_holds SET status='saved', report_id=? WHERE id=?", (result["id"], hold["id"]))
                    saved += 1
                if saved:
                    self._run_matching(conn)
            return saved
        except Exception:
            return 0

    def desk_hold_status(self, staff, hold_id):
        staff = self._guard(staff, "moderate")
        with self.db.connect() as conn:
            row = conn.execute("SELECT * FROM desk_holds WHERE id=?", (int(hold_id),)).fetchone()
        if row is None or row["staff_id"] != staff.id:
            raise DomainError("That desk report is not open.", 404)
        if row["status"] == "waiting":
            with self.db.connect() as conn:
                person = conn.execute("SELECT * FROM users WHERE lower(email)=?", (row["guest_email"].strip().lower(),)).fetchone()
            if person and person["role"] == "guest" and person["password_hash"] and person["active"] and not person["blocked"]:
                self.claim_desk_holds(User.from_row(person))
                with self.db.connect() as conn:
                    row = conn.execute("SELECT * FROM desk_holds WHERE id=?", (row["id"],)).fetchone()
        return {"status": row["status"], "email": row["guest_email"], "report_id": row["report_id"]}

    def create_found_report(self, user, data):
        user = self._guard(user, "report_found")
        values = {key: self._text(data, key) for key in ("category", "description", "place")}
        values["color"] = self._text(data, "color", required=False, maximum=40)
        values["brand"] = self._brand(data)
        values["category"] = self._category(values["category"])
        values["date_found"] = self._date(data, "date_found")
        values["time_found"] = self._time(data, "time_found")
        values["where_now"] = self._text(data, "where_now", required=False, maximum=20) or "with_me"
        if values["where_now"] not in FOUND_NOW:
            raise DomainError("Say where the item is now.")
        if values["where_now"] == "with_me":
            values["turn_in_deadline"] = self._date(data, "turn_in_deadline", future=True)
            if values["turn_in_deadline"] < values["date_found"]:
                raise DomainError("The turn-in day cannot be earlier than the day it was found.")
        else:
            values["turn_in_deadline"] = values["date_found"]
        with self._tx() as conn:
            submission = Submission(conn, user, "found_report", data)
            if submission.result is not None:
                return submission.result
            self._daily_cap(conn, user, "found")
            values["photo_id"] = self._photo(conn, user, data.get("photo_id"), "report_photo")
            keys = list(values)
            cursor = conn.execute(f"INSERT INTO found_reports(finder_id,{','.join(keys)}) VALUES({','.join('?' for _ in range(len(keys)+1))})",
                                  (user.id, *[values[k] for k in keys]))
            result = self._row(conn, "found_reports", cursor.lastrowid)
            AuditLog(conn).record(user, "FOUND_REPORT_CREATED", f"Report {result['id']}; awaiting physical turn-in")
            return submission.save(result, "id", "status")

    def review_report(self, admin, data):
        """Mark a guest's report as checked, hide a spam report (kept in the database), or show it again."""
        admin = self._guard(admin, "moderate")
        kind, action = str(data.get("kind", "")), str(data.get("action", ""))
        if kind not in ("lost", "found") or action not in ("checked", "hide", "unhide"):
            raise DomainError("Choose a report and an action.")
        if action == "checked" and kind != "lost":
            raise DomainError("Only lost reports need a check.")
        table = "lost_reports" if kind == "lost" else "found_reports"
        reason = self._text(data, "reason", required=action == "hide", maximum=500)
        with self._tx() as conn:
            row = self._row(conn, table, data.get("id"))
            if action == "checked":
                conn.execute("UPDATE lost_reports SET flagged=0 WHERE id=?", (row["id"],))
                self._notify(conn, row["owner_id"], "CSA checked your lost report. Matching can start.", row["id"])
            else:
                conn.execute(f"UPDATE {table} SET hidden=? WHERE id=?", (int(action == "hide"), row["id"]))
                if action == "hide" and kind == "lost":
                    conn.execute("DELETE FROM matches WHERE report_id=? AND status='suggested'", (row["id"],))
            names = {"checked": "REPORT_CHECKED", "hide": "REPORT_HIDDEN", "unhide": "REPORT_RESTORED"}
            AuditLog(conn).record(admin, names[action], f"{kind.title()} report {row['id']}; {reason or 'no note'}")
            if action == "unhide" and kind == "lost":
                self._run_matching(conn, admin)
            return self._row(conn, table, row["id"])
