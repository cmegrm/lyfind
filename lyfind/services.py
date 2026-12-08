"""Application entry point: delegate each task to a focused OOP service.

The web layer and demo keep using Service. Start here, then open the workflow
module for the task you want to understand. No dynamic method dispatch is used.
"""
from pathlib import Path
from lyfind.submissions import Submission
from lyfind.domain import DomainError
from lyfind.file_records import LostReportFileStore
from lyfind.serialization import ClaimJsonStore
from lyfind.workflows.base import AuditLog, WorkflowBase, WorkflowContext
from lyfind.workflows.reports import ReportService
from lyfind.workflows.inventory import InventoryService
from lyfind.workflows.matching import MatchService
from lyfind.workflows.claims import ClaimService
from lyfind.workflows.accounts import AccountService
from lyfind.workflows.dashboard import DashboardService


class Service(WorkflowBase):
    """Compose the services while keeping the public application interface stable."""

    def __init__(self, db, upload_dir=None, matcher=None, record_log_path=None, claim_json_path=None):
        context = WorkflowContext(db, upload_dir, matcher)
        super().__init__(context)
        self.matching = MatchService(context)
        context.matching = self.matching
        self.reports = ReportService(context)
        self.inventory = InventoryService(context)
        self.claims = ClaimService(context)
        self.accounts = AccountService(context)
        self.overview = DashboardService(context)
        default_log = (Path(upload_dir).parent / "lost_reports_log.txt") if upload_dir else Path("data/lost_reports_log.txt")
        self.file_records = LostReportFileStore(record_log_path or default_log)
        default_json = (Path(upload_dir).parent / "claims_state.json") if upload_dir else Path("data/claims_state.json")
        self.claim_store = ClaimJsonStore(claim_json_path or default_json)

    def submit_feedback(self, user, data):
        user = self._guard(user, "view_own")
        message = data.get("message")
        message = message.strip() if isinstance(message, str) else ""
        if not message:
            raise DomainError("Enter your feedback.", field="message")
        if len(message) > 2000:
            raise DomainError("Use 2,000 characters or fewer.", field="message")
        with self._tx() as conn:
            submission = Submission(conn, user, "feedback", data)
            if submission.result is not None:
                return submission.result
            recent = conn.execute(
                "SELECT COUNT(*) FROM feedback WHERE user_id=? "
                "AND created_at >= strftime('%Y-%m-%dT%H:%M:%SZ','now','-1 day')",
                (user.id,),
            ).fetchone()[0]
            if recent >= 10:
                raise DomainError("You have reached the feedback limit. Try again later.", 429)
            row = conn.execute("INSERT INTO feedback(user_id, message) VALUES(?,?)", (user.id, message))
            return submission.save({"id": row.lastrowid}, "id")

    def prepare_matching(self):
        """Load the optional local AI before handling requests."""
        return self.ai.prepare()

    def create_lost_report(self, user, data):
        saved = self.reports.create_lost_report(user, data)
        # Safely append a readable copy to the text log without affecting the saved database record.
        self.file_records.append_record(saved)
        return saved

    def export_lost_reports_text(self, admin):
        self._guard(admin, "view_inventory")
        with self.db.connect() as conn:
            rows = [dict(row) for row in conn.execute("SELECT * FROM lost_reports ORDER BY id")]
        return self.file_records.write_records(rows)

    def read_lost_reports_text(self):
        return self.file_records.read_records()

    def save_claims_json(self, claims):
        return self.claim_store.save_claims(claims)

    def load_claims_json(self):
        return self.claim_store.load_claims()

    def clear_demo_data(self, actor=None):
        """Remove demo reports, items, matches, claims, and uploads while keeping accounts and audit logs."""
        tables = (
            "notifications",
            "claim_information",
            "claim_answers",
            "claims",
            "match_feedback",
            "matching_run_results",
            "matching_runs",
            "matches",
            "item_photos",
            "lost_report_photos",
            "desk_holds",
            "items",
            "found_reports",
            "lost_reports",
            "feedback",
            "submission_receipts",
            "uploads",
        )
        with self._tx() as conn:
            conn.execute("UPDATE uploads SET claim_id=NULL")
            for table in tables:
                conn.execute(f"DELETE FROM {table}")
            has_cache = conn.execute(
                "SELECT 1 FROM sqlite_master WHERE type='table' AND name='ai_match_cache'"
            ).fetchone() if getattr(self.db, "backend", "sqlite") == "sqlite" else None
            if has_cache:
                conn.execute("DELETE FROM ai_match_cache")
            AuditLog(conn).record(actor, "DEMO_CLEAR", "Cleared demo reports, items, matches, and claims")
        return {"cleared": True, "message": "Demo data cleared."}

    def undo_demo_step(self, actor=None):
        """Undo the most recent demo workflow step (handover, approval, check, match decision, or item receipt)."""
        with self._tx() as conn:
            conn.execute("DELETE FROM submission_receipts")
            # 1. Undo latest claim step if any claim exists
            claim = conn.execute("SELECT * FROM claims ORDER BY id DESC LIMIT 1").fetchone()
            if claim:
                cid = claim["id"]
                st = claim["status"]
                if st == "released":
                    conn.execute("UPDATE claims SET status='approved', released_by=NULL, released_at=NULL WHERE id=?", (cid,))
                    conn.execute("UPDATE items SET status='under_verification' WHERE id=?", (claim["item_id"],))
                    conn.execute("UPDATE lost_reports SET status='open' WHERE id=?", (claim["report_id"],))
                    msg = f"Undid handover — Claim #{cid} is back to Approved."
                elif st == "approved":
                    conn.execute("UPDATE uploads SET claim_id=NULL WHERE claim_id=?", (cid,))
                    conn.execute(
                        "UPDATE claims SET status='verified', approved_by=NULL, approved_at=NULL, "
                        "claimant_photo=NULL, id_photo=NULL, signature=NULL, evidence_captured_at=NULL WHERE id=?",
                        (cid,),
                    )
                    msg = f"Undid approval — Claim #{cid} is back to Verified."
                elif st == "verified":
                    conn.execute("UPDATE claims SET status='step2_pending', in_person_verified_by=NULL WHERE id=?", (cid,))
                    msg = f"Undid office check — Claim #{cid} is back to Office check."
                elif st == "step2_pending" and claim["in_person_consent"]:
                    conn.execute(
                        "UPDATE claims SET in_person_consent=0, consent_at=NULL, consent_purpose=NULL, consent_recorded_by=NULL WHERE id=?",
                        (cid,),
                    )
                    msg = f"Undid office consent — Claim #{cid} is ready for Start office check."
                elif st == "step2_pending":
                    conn.execute("UPDATE claims SET status='step1_pending', online_verified_by=NULL WHERE id=?", (cid,))
                    msg = f"Undid online check — Claim #{cid} is back to Online check."
                else:
                    conn.execute("UPDATE uploads SET claim_id=NULL WHERE claim_id=?", (cid,))
                    conn.execute("DELETE FROM notifications WHERE claim_id=?", (cid,))
                    conn.execute("DELETE FROM claim_information WHERE claim_id=?", (cid,))
                    conn.execute("DELETE FROM claim_answers WHERE claim_id=?", (cid,))
                    conn.execute("DELETE FROM claims WHERE id=?", (cid,))
                    conn.execute("UPDATE items SET status='available' WHERE id=?", (claim["item_id"],))
                    msg = f"Undid Claim #{cid} — Item is back to Available."
                AuditLog(conn).record(actor, "DEMO_UNDO", msg)
                return {"undone": True, "message": msg}

            # 2. Undo latest confirmed/dismissed match invitation
            match = conn.execute("SELECT * FROM matches WHERE status IN ('confirmed','dismissed') ORDER BY id DESC LIMIT 1").fetchone()
            if match:
                conn.execute("UPDATE matches SET status='suggested', decided_by=NULL WHERE id=?", (match["id"],))
                conn.execute("DELETE FROM notifications WHERE report_id=?", (match["report_id"],))
                msg = f"Undid match decision — Match #{match['id']} is back to Suggested."
                AuditLog(conn).record(actor, "DEMO_UNDO", msg)
                return {"undone": True, "message": msg}

            # 3. Undo latest received item -> return its found_report to awaiting_turn_in
            item = conn.execute("SELECT * FROM items ORDER BY id DESC LIMIT 1").fetchone()
            if item:
                iid = item["id"]
                conn.execute("DELETE FROM match_feedback WHERE item_id=?", (iid,))
                conn.execute("DELETE FROM matching_run_results WHERE item_id=?", (iid,))
                conn.execute("DELETE FROM matches WHERE item_id=?", (iid,))
                conn.execute("DELETE FROM item_photos WHERE item_id=?", (iid,))
                conn.execute("DELETE FROM items WHERE id=?", (iid,))
                if item["found_report_id"]:
                    conn.execute("UPDATE found_reports SET status='awaiting_turn_in' WHERE id=?", (item["found_report_id"],))
                    msg = f"Undid Receive item — Found report #{item['found_report_id']} is back to Awaiting arrival."
                else:
                    msg = f"Undid Receive item — Removed inventory item #{iid}."
                AuditLog(conn).record(actor, "DEMO_UNDO", msg)
                return {"undone": True, "message": msg}

            return {"undone": False, "message": "Nothing left to undo."}

    def create_lost_report_for_guest(self, staff, data, auth=None, ip='local'):
        return self.reports.create_lost_report_for_guest(staff, data, auth, ip)

    def claim_desk_holds(self, user):
        return self.reports.claim_desk_holds(user)

    def desk_hold_status(self, staff, hold_id):
        return self.reports.desk_hold_status(staff, hold_id)

    def create_found_report(self, user, data):
        return self.reports.create_found_report(user, data)

    def review_report(self, admin, data):
        return self.reports.review_report(admin, data)

    def receive_item(self, admin, data):
        return self.inventory.receive_item(admin, data)

    def export_inventory(self, staff):
        return self.inventory.export_inventory(staff)

    def expire_items(self, admin):
        return self.inventory.expire_items(admin)

    def authorize_upload(self, user, kind, claim_id=None):
        return self.inventory.authorize_upload(user, kind, claim_id)

    def file_access(self, user, file_id):
        return self.inventory.file_access(user, file_id)

    def run_matching(self, admin):
        return self.matching.run_matching(admin)

    def record_match_feedback(self, admin, match_id, judgment, revision):
        return self.matching.record_feedback(admin, match_id, judgment, revision)

    def decide_match(self, admin, match_id, confirmed):
        return self.matching.decide_match(admin, match_id, confirmed)

    def submit_claim(self, user, data):
        return self.claims.submit_claim(user, data)

    def verify_online(self, admin, claim_id, passed, reason=''):
        return self.claims.verify_online(admin, claim_id, passed, reason)

    def record_consent(self, user, claim_id, data):
        return self.claims.record_consent(user, claim_id, data)

    def verify_in_person(self, admin, claim_id, passed, reason=''):
        return self.claims.verify_in_person(admin, claim_id, passed, reason)

    def approve_claim(self, admin, claim_id, data):
        return self.claims.approve_claim(admin, claim_id, data)

    def release_item(self, admin, claim_id, data=None):
        return self.claims.release_item(admin, claim_id, data)

    def manage_staff(self, admin, data):
        return self.accounts.manage_staff(admin, data)

    def set_blocked(self, admin, user_id, blocked, reason=''):
        return self.accounts.set_blocked(admin, user_id, blocked, reason)

    def set_person_password(self, admin, data):
        return self.accounts.set_person_password(admin, data)

    def edit_member_profile(self, admin, data):
        return self.accounts.edit_member_profile(admin, data)

    def end_member_sessions(self, admin, data):
        return self.accounts.end_member_sessions(admin, data)

    def update_profile(self, user, data):
        return self.accounts.update_profile(user, data)

    def change_password(self, user, data):
        return self.accounts.change_password(user, data)

    def roster_save(self, admin, data):
        return self.accounts.roster_save(admin, data)

    def roster_import(self, admin, text):
        return self.accounts.roster_import(admin, text)

    def dashboard(self, user):
        return self.overview.dashboard(user)

