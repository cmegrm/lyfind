"""Compare reports with inventory and review suggested matches."""
import json
import os
from collections import defaultdict
from dataclasses import asdict
from hashlib import sha256

from lyfind.matching import MatchingServiceFactory, POSSIBLE, SCORING_VERSION, TypedDetailsMatchingService, settle_ambiguity
from lyfind.storage import resolve_upload
from lyfind.users import DomainError

from .base import AuditLog, WorkflowBase


def lower_candidates(pairs, minimum, limit):
    """Select a bounded, deterministic list of eligible lower-score pairs."""
    candidates = [(item_id, info) for item_id, info in pairs
                  if info["level"] == "hidden" and info["contributions"]
                  and (info.get("cap") is None or info["cap"] >= POSSIBLE)
                  and minimum <= info["total"] < POSSIBLE]
    return sorted(candidates, key=lambda pair: (-pair[1]["total"], -pair[1]["raw_total"], pair[0]))[:limit]


def lower_queue_settings():
    def setting(name, default, low, high):
        try:
            return max(low, min(high, int(os.getenv(name, default))))
        except ValueError:
            return default

    return setting("MATCH_REVIEW_MIN", 55, 1, POSSIBLE - 1), setting("MATCH_REVIEW_TOP_K", 5, 0, 20)


def score_revision(match):
    return sha256(match["score_details"].encode()).hexdigest()


def _ensure_ai_match_cache(conn):
    conn.execute(
        "CREATE TABLE IF NOT EXISTS ai_match_cache ("
        "cache_key VARCHAR(64) PRIMARY KEY, "
        "method VARCHAR(32) NOT NULL, "
        "details TEXT NOT NULL)"
    )


def _pair_cache_key(report, item, method, model, weights):
    payload = {
        "v": SCORING_VERSION,
        "method": method,
        "model": model,
        "weights": weights,
        "r": [
            report.get("category"), report.get("description"), report.get("identifying_marks"),
            report.get("color"), report.get("brand"), report.get("place"), report.get("date_lost"),
            report.get("photo_id"), report.get("photo_path"), report.get("extra_photo_paths") or [],
        ],
        "i": [
            item.get("category"), item.get("description"), item.get("private_details"),
            item.get("color"), item.get("brand"), item.get("place"), item.get("date_found"),
            item.get("photo_id"), item.get("photo_path"), item.get("extra_photo_paths") or [],
        ],
    }
    return sha256(json.dumps(payload, sort_keys=True, default=str).encode()).hexdigest()


class MatchService(WorkflowBase):
    """Compare reports with inventory and review suggested matches."""

    def run_matching(self, admin):
        admin = self._guard(admin, "run_matching")
        with self._tx() as conn:
            result = self._run_matching(conn, admin)
            minimum, limit = lower_queue_settings()
            configuration = {"model": self.ai.status()["model"], "score_version": SCORING_VERSION, "weights": asdict(self.ai.weights),
                             "calibration": asdict(self.ai.calibration), "lower_min": minimum, "lower_top_k": limit,
                             "multi_photo_ranking": os.getenv("MATCH_MULTIPHOTO", "0") == "1"}
            run = conn.execute("INSERT INTO matching_runs(actor_id,configuration) VALUES(?,?)",
                               (admin.id, json.dumps(configuration)))
            conn.executemany(
                "INSERT INTO matching_run_results(run_id,report_id,item_id,score,level,method) VALUES(?,?,?,?,?,?)",
                ((run.lastrowid, row["report_id"], row["item_id"], row["score"], row["level"], row["method"])
                 for row in result["suggestions"]),
            )
            return result


    def _run_matching(self, conn, actor=None):
        """Score every open report against every available item. Safe to repeat: one row per pair, best first."""
        log = AuditLog(conn)
        if self.matcher:
            matcher = self.matcher
        else:
            matcher = MatchingServiceFactory.create(self.ai.adapter is not None, self.ai.adapter,
                        weights=self.ai.weights, calibration=self.ai.calibration,
                        log=lambda a, d: log.record(actor, a, d+' '+self.ai.reason))
        # Suggestions that no longer make sense disappear: report closed or hidden, item gone or already being claimed.
        conn.execute("""DELETE FROM matches WHERE status='suggested' AND (
            report_id NOT IN (SELECT id FROM lost_reports WHERE status='open' AND hidden=0)
            OR item_id NOT IN (SELECT id FROM items WHERE status='available'
                AND NOT EXISTS (SELECT 1 FROM claims c WHERE c.item_id=items.id AND c.status IN ('step1_pending','information_required','step2_pending','verified','approved'))))""")
        reports = [dict(r) for r in conn.execute("SELECT * FROM lost_reports WHERE status='open' AND hidden=0")]
        items = [dict(r) for r in conn.execute("SELECT * FROM items WHERE status='available' AND NOT EXISTS (SELECT 1 FROM claims c WHERE c.item_id=items.id AND c.status IN ('step1_pending','information_required','step2_pending','verified','approved'))")]
        for row in reports + items:
            if row.get("photo_id"):
                photo = self._row(conn, "uploads", row["photo_id"])
                try:
                    row["photo_path"] = str(resolve_upload(self.upload_dir, photo["path"])) if self.upload_dir else photo["path"]
                except DomainError:
                    # Broken legacy references cannot prevent a report or receipt from saving.
                    row["photo_path"] = None
        reports_by_id = {report["id"]: report for report in reports}
        for photo in conn.execute(
            "SELECT p.report_id,u.path FROM lost_report_photos p JOIN uploads u ON u.id=p.upload_id ORDER BY p.position"
        ):
            report = reports_by_id.get(photo["report_id"])
            if report is not None:
                try:
                    path = str(resolve_upload(self.upload_dir, photo["path"])) if self.upload_dir else photo["path"]
                except DomainError:
                    continue
                report.setdefault("extra_photo_paths", []).append(path)
        items_by_id = {item["id"]: item for item in items}
        for photo in conn.execute(
            "SELECT p.item_id,u.path FROM item_photos p JOIN uploads u ON u.id=p.upload_id ORDER BY p.position"
        ):
            item = items_by_id.get(photo["item_id"])
            if item is not None:
                try:
                    path = str(resolve_upload(self.upload_dir, photo["path"])) if self.upload_dir else photo["path"]
                except DomainError:
                    continue
                item.setdefault("extra_photo_paths", []).append(path)
        saved, scored = [], []
        by_category = defaultdict(list)
        for item in items:
            by_category[str(item["category"]).strip().casefold()].append(item)
        reviewed = {(row["report_id"], row["item_id"])
                    for row in conn.execute("SELECT report_id,item_id FROM matches WHERE status!='suggested'")}
        ai_status = self.ai.status()
        use_cache = matcher.method == "gemini_ai"
        if use_cache:
            _ensure_ai_match_cache(conn)
        weights_dict = asdict(self.ai.weights)
        for report in reports:
            for item in by_category[str(report["category"]).strip().casefold()]:
                if (report["id"], item["id"]) in reviewed:
                    continue
                cache_key = None
                details = None
                method = matcher.method
                if use_cache:
                    cache_key = _pair_cache_key(report, item, method, ai_status["model"], weights_dict)
                    cached = conn.execute(
                        "SELECT details FROM ai_match_cache WHERE cache_key=? AND method=?",
                        (cache_key, method),
                    ).fetchone()
                    if cached:
                        details = json.loads(cached["details"])
                if details is None:
                    try:
                        details = matcher.evaluate(report, item)
                        method = matcher.method
                        if use_cache and cache_key and not str(details.get("note") or "").startswith("Gemini AI check was unavailable"):
                            conn.execute("DELETE FROM ai_match_cache WHERE cache_key=?", (cache_key,))
                            conn.execute(
                                "INSERT INTO ai_match_cache(cache_key,method,details) VALUES(?,?,?)",
                                (cache_key, method, json.dumps(details)),
                            )
                    except Exception:
                        log.record(actor, "AI_UNAVAILABLE", "Embedding failed; used typed details for this comparison")
                        details = TypedDetailsMatchingService(self.ai.weights).evaluate(report, item)
                        details["note"] = "The photo check failed for this pair, so only typed details were used. The score is capped below Strong."
                        method = "typed_details"
                details["model"] = "none" if method == "typed_details" else ai_status["model"] if method == ai_status["method"] else "custom"
                scored.append((report["id"], item["id"], details, method))
        settle_ambiguity([(r, i, d) for r, i, d, _ in scored])
        minimum, limit = lower_queue_settings()
        per_report = defaultdict(list)
        for report_id, item_id, details, _ in scored:
            per_report[report_id].append((item_id, details))
        lower = {(report_id, item_id)
                 for report_id, pairs in per_report.items()
                 for item_id, _ in lower_candidates(pairs, minimum, limit)}

        # Replace stale suggestions, while keeping IDs for pairs that remain in either queue.
        retained = set()
        for report_id, item_id, details, method in scored:
            score, level = details["total"], details["level"]
            pair = (report_id, item_id)
            if pair in lower:
                details["level"] = "lower"
                # The existing database has two storage tiers. JSON carries the review tier.
                level = "possible"
            elif level not in ("strong", "possible"):
                continue
            retained.add(pair)
            conn.execute("INSERT INTO matches(report_id,item_id,score,level,method,score_details) VALUES(?,?,?,?,?,?) ON CONFLICT(report_id,item_id) DO UPDATE SET score=excluded.score,level=excluded.level,method=excluded.method,score_details=excluded.score_details",
                         (report_id, item_id, score, level, method, json.dumps(details)))
            saved.append({"report_id": report_id, "item_id": item_id, "score": score, "level": details["level"], "method": method})
        stale = [(row["report_id"], row["item_id"])
                 for row in conn.execute("SELECT report_id,item_id FROM matches WHERE status='suggested'")
                 if (row["report_id"], row["item_id"]) not in retained]
        conn.executemany("DELETE FROM matches WHERE report_id=? AND item_id=? AND status='suggested'", stale)
        saved.sort(key=lambda m: -m["score"])
        log.record(actor, "MATCHING_RUN", f"{len(saved)} suggestions saved; owners are not notified of suggestions")
        return {"suggestions": saved, "count": len(saved),
                "lower_count": sum(match["level"] == "lower" for match in saved)}

    def record_feedback(self, admin, match_id, judgment, revision):
        admin = self._guard(admin, "decide_match")
        if judgment not in ("same", "different", "uncertain"):
            raise DomainError("Choose a matching judgment.", field="judgment")
        with self._tx() as conn:
            match = self._row(conn, "matches", match_id)
            if revision != score_revision(match):
                raise DomainError("The score changed. Refresh the candidate and review it again.", 409)
            details = json.loads(match["score_details"])
            saved = conn.execute(
                """INSERT INTO match_feedback(report_id,item_id,reviewer_id,judgment,score,scoring_version,method,model)
                   VALUES(?,?,?,?,?,?,?,?)
                   ON CONFLICT(report_id,item_id,reviewer_id) DO UPDATE SET
                     judgment=excluded.judgment, score=excluded.score, scoring_version=excluded.scoring_version,
                     method=excluded.method, model=excluded.model, created_at=excluded.created_at
                   WHERE match_feedback.judgment IS NOT excluded.judgment
                      OR match_feedback.score IS NOT excluded.score
                      OR match_feedback.scoring_version IS NOT excluded.scoring_version
                      OR match_feedback.method IS NOT excluded.method
                      OR match_feedback.model IS NOT excluded.model""",
                (match["report_id"], match["item_id"], admin.id, judgment, match["score"], details.get("version"),
                 match["method"], details.get("model") or "unknown"),
            )
            if saved.rowcount:
                AuditLog(conn).record(admin, "MATCH_FEEDBACK", f"Report {match['report_id']}; item {match['item_id']}; {judgment}")
            return {"judgment": judgment}

    def decide_match(self, admin, match_id, confirmed):
        admin = self._guard(admin, "decide_match")
        if not isinstance(confirmed, bool):
            raise DomainError("Choose confirm or dismiss.")
        with self._tx() as conn:
            match = self._row(conn, "matches", match_id)
            if match["status"] != "suggested":
                raise DomainError("This suggestion has already been reviewed.")
            item = self._row(conn, "items", match["item_id"])
            report = self._row(conn, "lost_reports", match["report_id"])
            if item["status"] != "available" or report["status"] != "open":
                raise DomainError("The item or report is no longer available for matching.")
            if confirmed and conn.execute(
                "SELECT 1 FROM claims WHERE item_id=? AND status IN ('step1_pending','information_required','step2_pending','verified','approved')",
                (item["id"],),
            ).fetchone():
                raise DomainError("This item already has an active claim.", 409)
            if confirmed and (report["flagged"] or report["hidden"]):
                raise DomainError("Check this guest's report first (open Lost reports and press Check report), then invite the owner.")
            status = "confirmed" if confirmed else "dismissed"
            conn.execute("UPDATE matches SET status=?,decided_by=? WHERE id=?", (status, admin.id, match_id))
            if confirmed:
                self._notify(conn, report["owner_id"], "CSA found a possible match. Answer a few questions so we can check that it is yours.", report["id"])
            AuditLog(conn).record(admin, "MATCH_" + status.upper(), f"Match {match_id}")
            return self._row(conn, "matches", match_id)
