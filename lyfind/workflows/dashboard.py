"""Read the records each role is allowed to see."""
import json
import time

from lyfind.claim_answers import ClaimAnswers

from .base import ACTIVE, WorkflowBase
from .matching import score_revision


class DashboardService(WorkflowBase):
    """Read the records each role is allowed to see."""

    def dashboard(self, user):
        user = self._guard(user, "view_own")
        with self.db.connect() as conn:
            def rows(sql, params=()):
                return [dict(r) for r in conn.execute(sql, params)]
            result = {"user": user.public(), "items": [], "reports": [], "found_reports": [], "claims": [],
                      "matches": [], "staff": [], "audit": [], "notifications": rows("SELECT * FROM notifications WHERE user_id=? ORDER BY id DESC LIMIT 100", (user.id,))}
            operational = "view_inventory" in user.permissions()
            result["reports"] = rows("SELECT r.*,u.name AS owner_name,u.role AS owner_role,u.email AS owner_email,u.phone AS owner_phone,u.student_number AS owner_number FROM lost_reports r JOIN users u ON u.id=r.owner_id " + ("" if operational else "WHERE owner_id=? AND r.hidden=0 ") + "ORDER BY r.hidden, r.flagged DESC, r.id DESC", () if operational else (user.id,))
            result["found_reports"] = rows("SELECT f.*,u.name AS finder_name,u.role AS finder_role,u.email AS finder_email,u.phone AS finder_phone FROM found_reports f JOIN users u ON u.id=f.finder_id " + ("" if operational else "WHERE finder_id=? AND f.hidden=0 ") + "ORDER BY f.hidden, f.id DESC", () if operational else (user.id,))
            report_photos = {}
            for photo in rows(
                "SELECT p.report_id,p.upload_id FROM lost_report_photos p JOIN lost_reports r ON r.id=p.report_id "
                + ("" if operational else "WHERE r.owner_id=? AND r.hidden=0 ") + "ORDER BY p.position",
                () if operational else (user.id,),
            ):
                report_photos.setdefault(photo["report_id"], []).append(photo["upload_id"])
            for report in result["reports"]:
                report["extra_photo_ids"] = report_photos.get(report["id"], [])
            claim_sql = "SELECT c.*,u.name AS claimant_name,u.email AS claimant_email,u.phone AS claimant_phone,u.student_number AS claimant_student_number,i.description AS item_description,i.private_details,i.photo_id AS item_photo_id,i.category AS item_category,r.description AS report_description FROM claims c JOIN users u ON u.id=c.claimant_id JOIN items i ON i.id=c.item_id JOIN lost_reports r ON r.id=c.report_id "
            result["claims"] = rows(claim_sql + ("" if operational else "WHERE c.claimant_id=? ") + "ORDER BY c.id DESC", () if operational else (user.id,))
            answers = ClaimAnswers(conn).for_claims(claim["id"] for claim in result["claims"])
            requests = {}
            for request in rows(
                "SELECT ci.id,ci.claim_id,ci.prompt,ci.requested_at,ci.response,ci.responded_at "
                "FROM claim_information ci JOIN claims c ON c.id=ci.claim_id "
                + ("" if operational else "WHERE c.claimant_id=? ") + "ORDER BY ci.id",
                () if operational else (user.id,),
            ):
                requests.setdefault(request["claim_id"], []).append(request)
            for claim in result["claims"]:
                claim["information_requests"] = requests.get(claim["id"], [])
                claim["reference"] = f"CSA-{claim['id']:06d}"
                claim["answers"] = answers[claim["id"]]
                claim["step1_passed"] = bool(claim["online_verified_by"])
                claim["step2_passed"] = bool(claim["in_person_verified_by"])
                if not operational:
                    for field in ("private_details", "item_photo_id", "claimant_photo", "id_photo", "signature"):
                        claim.pop(field, None)
                    claim["item_description"] = claim["item_category"].replace("_", " ").title() + " held by CSA"
            if operational:
                groups = {}
                for report in result["reports"]:
                    if not report["hidden"] and report["status"] == "open":
                        key = (report["owner_id"], report["category"], report["date_lost"],
                               report["place"], " ".join(report["description"].casefold().split()))
                        groups.setdefault(key, []).append(report)
                for reports in groups.values():
                    if len(reports) > 1:
                        for report in reports:
                            report["possible_duplicates"] = len(reports) - 1
                result['matching_status'] = self.ai.status()
                result["items"] = rows("SELECT i.*,u.name AS recorded_by_name, (SELECT COUNT(*) FROM claims c WHERE c.item_id=i.id AND c.status IN ('step1_pending','information_required','step2_pending','verified','approved')) AS active_claims FROM items i JOIN users u ON u.id=i.recorded_by ORDER BY i.id DESC")
                result["matches"] = rows("SELECT m.*,i.category,i.description AS item_description,i.private_details,i.photo_id AS item_photo_id,i.place AS item_place,i.color AS item_color,i.date_found,r.description AS report_description,r.photo_id AS report_photo_id,r.place AS report_place,r.color AS report_color,r.date_lost,r.owner_id,r.flagged AS report_flagged,u.name AS owner_name,u.role AS owner_role FROM matches m JOIN items i ON i.id=m.item_id JOIN lost_reports r ON r.id=m.report_id JOIN users u ON u.id=r.owner_id WHERE r.hidden=0 ORDER BY CASE m.status WHEN 'suggested' THEN 0 ELSE 1 END, m.score DESC, m.id DESC")
                judgments = {(row["report_id"], row["item_id"]): row for row in rows(
                    "SELECT report_id,item_id,judgment,created_at FROM match_feedback WHERE reviewer_id=?", (user.id,))}
                additional = {}
                for photo in rows("SELECT item_id,upload_id FROM item_photos ORDER BY item_id,position"):
                    additional.setdefault(photo["item_id"], []).append(photo["upload_id"])
                for item in result["items"]:
                    item["extra_photo_ids"] = additional.get(item["id"], [])
                result["matching_runs"] = rows(
                    "SELECT runs.id,runs.created_at,runs.configuration,COUNT(results.item_id) AS candidates "
                    "FROM (SELECT * FROM matching_runs ORDER BY id DESC LIMIT 25) runs "
                    "LEFT JOIN matching_run_results results ON results.run_id=runs.id "
                    "GROUP BY runs.id ORDER BY runs.id DESC"
                )
                for run in result["matching_runs"]:
                    run["configuration"] = json.loads(run["configuration"])
                for match in result['matches']:
                    match["revision"] = score_revision(match)
                    match["staff_feedback"] = judgments.get((match["report_id"], match["item_id"]))
                    match["owner_extra_photo_ids"] = report_photos.get(match["report_id"], [])
                    match["extra_photo_ids"] = additional.get(match["item_id"], [])
                    match['score_details'] = json.loads(match['score_details'] or '{}')
                    if match['score_details'].get('level') == 'lower':
                        match['level'] = 'lower'
            if "manage_staff" in user.permissions():
                result["feedback"] = rows(
                    "SELECT f.id,f.message,f.created_at,u.name,u.email FROM feedback f "
                    "JOIN users u ON u.id=f.user_id ORDER BY f.id DESC LIMIT 250"
                )
                result["staff"] = rows("SELECT id,name,first_name,middle_name,last_name,suffix,email,student_number,role,active,blocked,created_at FROM users WHERE role IN ('staff','admin') ORDER BY id")
                result["roster"] = rows("SELECT * FROM roster ORDER BY email LIMIT 2000")
                result["people"] = rows("SELECT u.id,u.name,u.first_name,u.middle_name,u.last_name,u.suffix,u.email,u.phone,u.student_number,u.role,u.active,u.blocked,u.email_verified,u.created_at,"
                                        "(SELECT COUNT(*) FROM lost_reports r WHERE r.owner_id=u.id) AS reports,"
                                        "(SELECT COUNT(*) FROM claims c WHERE c.claimant_id=u.id) AS claims,"
                                        "(SELECT COUNT(*) FROM sessions s WHERE s.user_id=u.id AND s.expires>?) AS active_sessions "
                                        "FROM users u WHERE u.role NOT IN ('staff','admin') ORDER BY u.blocked DESC, u.id DESC LIMIT 500", (time.time(),))
                result["audit"] = rows("SELECT a.*,COALESCE(u.name,'System') AS actor_name FROM audit_logs a LEFT JOIN users u ON u.id=a.actor_id ORDER BY a.id DESC LIMIT 250")
            if not operational:
                # Keep the response shape stable without exposing inventory to members.
                result["recent_found"] = []
                result["matches"] = rows("SELECT m.id,m.report_id,m.item_id,m.status,i.category,i.status AS item_status,r.description AS report_description FROM matches m JOIN items i ON i.id=m.item_id JOIN lost_reports r ON r.id=m.report_id WHERE m.status='confirmed' AND r.owner_id=? AND r.status='open' AND r.hidden=0 ORDER BY m.id DESC", (user.id,))
                for match in result["matches"]:
                    busy = conn.execute("SELECT COUNT(*) FROM claims WHERE item_id=? AND status IN ('step1_pending','information_required','step2_pending','verified','approved')", (match["item_id"],)).fetchone()[0]
                    attempts = conn.execute("SELECT COUNT(*) FROM claims WHERE claimant_id=? AND item_id=? AND status='rejected'", (user.id, match["item_id"])).fetchone()[0]
                    match["can_claim"] = match["item_status"] == "available" and not busy and attempts < 3
                    match["eligibility_note"] = ("You have used all 3 tries for this item." if attempts >= 3 else "Someone else is already verifying this item." if busy else "This item is no longer available to claim." if match["item_status"] != "available" else "")
            result["stats"] = {"items": len(result["items"]), "reports": len(result["reports"]), "claims": len(result["claims"]),
                               "available": sum(i["status"] == "available" for i in result["items"]),
                               "pending": sum(c["status"] in ACTIVE for c in result["claims"]),
                               "released": sum(c["status"] == "released" for c in result["claims"]),
                               "suggestions": sum(m["status"] == "suggested" for m in result["matches"])}
            return result
