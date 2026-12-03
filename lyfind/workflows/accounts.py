"""Profiles, passwords, staff accounts, and the school roster."""
import re

from lyfind.auth import require_account_number, student_number
from lyfind.language import too_long
from lyfind.passwords import first_problem
from lyfind.users import STAFF_ROLES, DomainError, User, check_password, hash_password, person_name, split_display_name

from .base import AuditLog, WorkflowBase


class AccountService(WorkflowBase):
    """Profiles, passwords, staff accounts, and the school roster."""

    def _required_name(self, data):
        keys = ("first_name", "middle_name", "last_name", "suffix")
        name, first, middle, last, suffix, problems = person_name(*(data.get(key, "") for key in keys))
        if problems:
            raise DomainError("Check the name fields.", fields=problems)
        return name, first, middle, last, suffix

    def manage_staff(self, admin, data):
        admin = self._guard(admin, "manage_staff")
        action = data.get("action", "create")
        with self._tx() as conn:
            if action == "create":
                role = data.get("role", "staff")
                if role not in STAFF_ROLES:
                    raise DomainError("Choose CSA staff or administrator.")
                name, first, middle, last, suffix = self._required_name(data)
                email = self._text(data, "email", maximum=254).casefold()
                if not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", email):
                    raise DomainError("Enter a valid staff email address.")
                weak = first_problem(str(data.get("password", "")), name, email)
                if weak:
                    raise DomainError(weak, field="password")
                number = require_account_number(data.get("student_number"))
                password = hash_password(str(data.get("password", "")))
                cursor = conn.execute(
                    "INSERT INTO users(first_name,middle_name,last_name,suffix,email,role,password_hash,student_number) VALUES(?,?,?,?,?,?,?,?)",
                    (first, middle, last, suffix, email, role, password, number))
                result = self._row(conn, "users", cursor.lastrowid)
                AuditLog(conn).record(admin, "STAFF_CREATED", f"Account {cursor.lastrowid}; role={role}")
            elif action == "update":
                staff = self._row(conn, "users", data.get("user_id"))
                if staff["role"] not in STAFF_ROLES:
                    raise DomainError("Use a new email. Student and guest accounts cannot be turned into staff here.")
                active_value = data.get("active", bool(staff["active"]))
                if not isinstance(active_value, bool):
                    raise DomainError("Choose active or inactive.")
                active = active_value
                role = data.get("role", staff["role"])
                if role not in STAFF_ROLES:
                    raise DomainError("Choose CSA staff or administrator.")
                loses_admin = staff["role"] == "admin" and staff["active"] and not staff["blocked"] and (not active or role != "admin")
                if loses_admin and conn.execute("SELECT COUNT(*) FROM users WHERE role='admin' AND active=1 AND blocked=0").fetchone()[0] <= 1:
                    raise DomainError("Keep at least one active CSA administrator.")
                if any(key in data for key in ("first_name", "middle_name", "last_name", "suffix")):
                    name, first, middle, last, suffix = self._required_name(data)
                else:
                    name = self._text(data, "name", required=False, maximum=120) or staff["name"]
                    if name == staff["name"]:
                        first, middle, last, suffix = (staff[key] for key in ("first_name", "middle_name", "last_name", "suffix"))
                    else:
                        first, middle, last, suffix = split_display_name(name)
                email = self._text(data, "email", required=False, maximum=254).casefold() or staff["email"]
                if not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", email):
                    raise DomainError("Enter a valid staff email address.")
                if data.get("password"):
                    weak = first_problem(str(data["password"]), name, email)
                    if weak:
                        raise DomainError(weak, field="password")
                number = require_account_number(data["student_number"]) if "student_number" in data else staff["student_number"]
                conn.execute(
                    "UPDATE users SET active=?,first_name=?,middle_name=?,last_name=?,suffix=?,email=?,role=?,student_number=? WHERE id=?",
                    (int(active), first, middle, last, suffix, email, role, number, staff["id"]))
                if data.get("password"):
                    conn.execute("UPDATE users SET password_hash=? WHERE id=?", (hash_password(str(data["password"])), staff["id"]))
                if not active or role != staff["role"] or data.get("password"):
                    conn.execute("DELETE FROM sessions WHERE user_id=?", (staff["id"],))
                result = self._row(conn, "users", staff["id"])
                AuditLog(conn).record(admin, "STAFF_UPDATED", f"Account {staff['id']}; role={role}; active={active}")
            else:
                raise DomainError("Choose add or update for this staff account.")
            result.pop("password_hash", None)
            return result

    def set_blocked(self, admin, user_id, blocked, reason=""):
        """Block or unblock a student, professor or guest. Staff accounts are managed on the Staff tab."""
        admin = self._guard(admin, "manage_accounts")
        if not isinstance(blocked, bool):
            raise DomainError("Choose block or unblock.")
        reason = str(reason or "").strip()
        if blocked and not reason:
            raise DomainError("Add a short reason so other staff know why.")
        if len(reason) > 500:
            raise DomainError(too_long("reason", 500))
        with self._tx() as conn:
            person = self._row(conn, "users", user_id)
            if person["role"] in STAFF_ROLES:
                raise DomainError("Staff accounts cannot be blocked here. Use the Staff tab.", 403)
            conn.execute("UPDATE users SET blocked=? WHERE id=?", (int(blocked), person["id"]))
            if blocked:
                conn.execute("DELETE FROM sessions WHERE user_id=?", (person["id"],))
            AuditLog(conn).record(admin, "USER_BLOCKED" if blocked else "USER_UNBLOCKED", f"Account {person['id']} ({person['role']}); {reason or 'no note'}")
            person.pop("password_hash", None)
            return {**person, "blocked": int(blocked)}

    def set_person_password(self, admin, data):
        """Replace an account password and revoke its sessions after identity confirmation."""
        admin = self._guard(admin, "manage_accounts")
        new = str(data.get("password") or "")
        confirm = str(data.get("confirm") or "")
        with self._tx() as conn:
            person = self._row(conn, "users", data.get("user_id"))
            if data.get("verified_identity") is not True:
                raise DomainError("Confirm the identity check to continue.", field="verified_identity")
            weak = first_problem(new, person["name"] or "", person["email"] or "")
            if weak:
                raise DomainError(weak, field="password")
            if confirm != new:
                raise DomainError("The two passwords are not the same.", field="confirm")
            conn.execute("UPDATE users SET password_hash=? WHERE id=?", (hash_password(new), person["id"]))
            conn.execute("DELETE FROM sessions WHERE user_id=?", (person["id"],))
            AuditLog(conn).record(admin, "PASSWORD_SET", f"Password changed for account {person['id']} ({person['role']}) after identity confirmation")
        return {"ok": True}

    def edit_member_profile(self, admin, data):
        """Correct member details without changing their identity or access privileges."""
        admin = self._guard(admin, "manage_accounts")
        if any(key in data for key in ("email", "role", "active", "blocked", "password")):
            raise DomainError("Use the separate access or password actions. Sign-in email and role stay unchanged.")
        _, first, middle, last, suffix = self._required_name(data)
        phone = self._phone(data.get("phone", ""))
        with self._tx() as conn:
            person = self._row(conn, "users", data.get("user_id"))
            if person["role"] in STAFF_ROLES:
                raise DomainError("Use Staff roles to edit a staff account.", 403)
            number = person["student_number"] or ""
            if person["role"] != "guest":
                number = require_account_number(self._derived_number(person["email"], person["role"]) or data.get("student_number", number))
            values = (first, middle, last, suffix, phone, number)
            if values == tuple(person[key] or "" for key in ("first_name", "middle_name", "last_name", "suffix", "phone", "student_number")):
                return {"changed": False}
            conn.execute("UPDATE users SET first_name=?,middle_name=?,last_name=?,suffix=?,phone=?,student_number=? WHERE id=?",
                         (*values, person["id"]))
            AuditLog(conn).record(admin, "ACCOUNT_PROFILE_UPDATED", f"Profile corrected for account {person['id']} ({person['role']})")
        return {"changed": True}

    def end_member_sessions(self, admin, data):
        """Sign a member out without blocking them or changing their password."""
        admin = self._guard(admin, "manage_accounts")
        if data.get("confirmed") is not True:
            raise DomainError("Confirm signing this account out of all devices.", field="confirmed")
        with self._tx() as conn:
            person = self._row(conn, "users", data.get("user_id"))
            if person["role"] in STAFF_ROLES:
                raise DomainError("Use Staff roles to manage a staff account.", 403)
            ended = conn.execute("DELETE FROM sessions WHERE user_id=?", (person["id"],)).rowcount
            AuditLog(conn).record(admin, "ACCOUNT_SESSIONS_ENDED", f"Ended {ended} sessions for account {person['id']} ({person['role']})")
        return {"ok": True, "ended": ended}

    def _phone(self, value):
        phone = self._text({"phone": value}, "phone", required=False, maximum=20)
        if not phone:
            return ""
        if not re.fullmatch(r"\+?[\d\s\-().]+", phone):
            raise DomainError("Use numbers only in the phone field.", 400, field="phone")
        digits = re.sub(r"\D", "", phone)
        if not 10 <= len(digits) <= 15:
            raise DomainError("Enter a phone number with 10 to 15 digits, like 0917 123 4567.", 400, field="phone")
        return phone

    def update_profile(self, user, data):
        """The signed-in person can change their name parts, phone, and ID / student number."""
        user = self._guard(user, "view_own")
        _, first, middle, last, suffix = self._required_name(data)
        phone = self._phone(data.get("phone", ""))
        parsed = self._derived_number(user.email, user.role)
        number = require_account_number(parsed or data.get("student_number", user.student_number)) if user.role != "guest" else user.student_number
        with self._tx() as conn:
            conn.execute("UPDATE users SET first_name=?, middle_name=?, last_name=?, suffix=?, phone=?, student_number=? WHERE id=?",
                         (first, middle, last, suffix, phone, number, user.id))
            AuditLog(conn).record(user, "PROFILE_UPDATED", "Name, phone, or number changed")
            row = conn.execute("SELECT * FROM users WHERE id=?", (user.id,)).fetchone()
        return User.from_row(row)

    def change_password(self, user, data):
        """A signed-in person sets a new password with the same rules as sign-up. No email is sent."""
        user = self._guard(user, "view_own")
        current = str(data.get("current_password") or "")
        new = str(data.get("password") or "")
        confirm = str(data.get("confirm") or "")
        if not current:
            raise DomainError("Enter your current password.", field="current_password")
        with self._tx() as conn:
            row = conn.execute("SELECT * FROM users WHERE id=?", (user.id,)).fetchone()
            if not row or not row["password_hash"] or not check_password(current, row["password_hash"]):
                raise DomainError("That current password is not right.", field="current_password")
            weak = first_problem(new, row["name"] or "", row["email"] or "")
            if weak:
                raise DomainError(weak, field="password")
            if confirm != new:
                raise DomainError("The two passwords are not the same.", field="confirm")
            conn.execute("UPDATE users SET password_hash=? WHERE id=?", (hash_password(new), user.id))
            AuditLog(conn).record(user, "PASSWORD_CHANGED", "Password changed")
        return {"ok": True}

    @staticmethod
    def _derived_number(email, role):
        """2000-9-99999 for 2000-9-99999@lpunetwork.edu.ph, so staff see the student number without typing it."""
        return student_number(email) if role == "student" else ""

    @staticmethod
    def _roster_email(value):
        email = str(value or "").strip().lower()
        if not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", email) or len(email) > 254:
            raise DomainError("Enter a valid school email address.", field="email")
        return email

    def roster_save(self, admin, data):
        """Add, switch on or off, or remove a school email on the allowed list."""
        admin = self._guard(admin, "manage_roster")
        action = str(data.get("action", "add"))
        with self._tx() as conn:
            if action == "add":
                email = self._roster_email(data.get("email"))
                role = str(data.get("role", "student") or "student")
                if role not in ("student", "professor"):
                    raise DomainError("Choose student or professor.", field="role")
                if any(key in data for key in ("first_name", "middle_name", "last_name", "suffix")):
                    name, *_ = self._required_name(data)
                else:
                    name = self._text(data, "name", required=False, maximum=120)
                number = require_account_number(self._derived_number(email, role) or data.get("student_number"))
                conn.execute("INSERT INTO roster(email,name,student_number,role) VALUES(?,?,?,?) "
                             "ON CONFLICT(email) DO UPDATE SET name=excluded.name,student_number=excluded.student_number,role=excluded.role,active=1",
                             (email, name, number, role))
                AuditLog(conn).record(admin, "ROSTER_ADDED", f"{email} as {role}")
            else:
                row = self._row(conn, "roster", data.get("id"))
                if action == "toggle":
                    active = not row["active"]
                    conn.execute("UPDATE roster SET active=? WHERE id=?", (int(active), row["id"]))
                    AuditLog(conn).record(admin, "ROSTER_ON" if active else "ROSTER_OFF", row["email"])
                elif action == "remove":
                    conn.execute("DELETE FROM roster WHERE id=?", (row["id"],))
                    AuditLog(conn).record(admin, "ROSTER_REMOVED", row["email"])
                else:
                    raise DomainError("Choose add, switch off or remove.")
            return {"roster": [dict(r) for r in conn.execute("SELECT * FROM roster ORDER BY email")]}

    def roster_import(self, admin, text):
        """CSV with a header row. Columns: email (required), name, student_number, role (student or professor)."""
        import csv
        import io
        admin = self._guard(admin, "manage_roster")
        text = str(text or "")
        if len(text) > 2_000_000:
            raise DomainError("That file is too large. Split it into smaller files.", 413)
        reader = csv.DictReader(io.StringIO(text.lstrip("\ufeff")))
        names = {(h or "").strip().lower().replace(" ", "_"): h for h in (reader.fieldnames or [])}
        if "email" not in names:
            raise DomainError("The first row must name the columns, and one column must be called email.")
        added, skipped = 0, []
        with self._tx() as conn:
            for number, row in enumerate(reader, start=2):
                get = lambda key: str(row.get(names.get(key, ""), "") or "").strip()
                try:
                    email = self._roster_email(get("email"))
                except DomainError:
                    skipped.append(f"Row {number}: not a valid email")
                    continue
                role = (get("role") or "student").lower()
                if role not in ("student", "professor"):
                    skipped.append(f"Row {number}: role must be student or professor")
                    continue
                try:
                    account_number = require_account_number(self._derived_number(email, role) or get("student_number"))
                except DomainError:
                    skipped.append(f"Row {number}: missing or invalid account number")
                    continue
                conn.execute("INSERT INTO roster(email,name,student_number,role) VALUES(?,?,?,?) "
                             "ON CONFLICT(email) DO UPDATE SET name=excluded.name,student_number=excluded.student_number,role=excluded.role,active=1",
                             (email, get("name")[:120], account_number, role))
                added += 1
                if added + len(skipped) > 20000:
                    raise DomainError("That file has too many rows. Split it into smaller files.", 413)
            AuditLog(conn).record(admin, "ROSTER_IMPORTED", f"{added} added or updated, {len(skipped)} skipped")
            return {"added": added, "skipped": skipped[:20], "skipped_count": len(skipped),
                    "roster": [dict(r) for r in conn.execute("SELECT * FROM roster ORDER BY email")]}
