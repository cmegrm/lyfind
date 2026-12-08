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

