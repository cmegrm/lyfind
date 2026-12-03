"""Physical reception, holding periods, and private file access."""
import csv
import io
import os

from lyfind.submissions import Submission
from lyfind.domain import Item
from lyfind.users import DomainError

from .base import AuditLog, WorkflowBase


def holding_days(value):
    if isinstance(value, bool) or not isinstance(value, (str, int)):
        raise ValueError("Holding days must be a whole number.")
    days = int(value)
    if not 1 <= days <= 30:
        raise ValueError("Holding days outside the supported range.")
    return days


def default_holding_days():
    try:
        return holding_days(os.getenv("UNCLAIMED_DAYS", "30"))
    except ValueError:
        return 30


class InventoryService(WorkflowBase):
    """Physical reception, holding periods, and private file access."""

    def receive_item(self, admin, data):
        admin = self._guard(admin, "receive_item")
        values = {key: self._text(data, key, key in {"category", "description", "place", "private_details"})
                  for key in ("category", "description", "color", "brand", "place", "private_details")}
        values["category"] = self._category(values["category"])
        values['brand'] = self._brand(data)
        values["date_found"] = self._date(data, "date_found")
        try:
            values["unclaimed_after_days"] = holding_days(data.get("unclaimed_after_days", default_holding_days()))
        except ValueError:
            raise DomainError("Choose 1 to 30 whole days (up to one month).", field="unclaimed_after_days") from None
        extra = data.get("extra_photo_ids", [])
        if not isinstance(extra, list) or len(extra) > 3:
            raise DomainError("Choose up to three additional photos.", field="extra_photos")
        with self._tx() as conn:
            submission = Submission(conn, admin, "receive_item", data)
            if submission.result is not None:
                return submission.result
            values["photo_id"] = self._photo(conn, admin, data.get("photo_id"), "item_photo", required=True)
            extra_ids = [self._photo(conn, admin, value, "item_photo", required=True) for value in extra]
            photo_ids = [values["photo_id"], *extra_ids]
            if len(set(photo_ids)) != len(photo_ids):
                raise DomainError("Choose a different photo for each view.", field="extra_photos")
            placeholders = ",".join("?" for _ in photo_ids)
            if conn.execute(
                f"SELECT 1 FROM items WHERE photo_id IN ({placeholders}) "
                f"UNION ALL SELECT 1 FROM item_photos WHERE upload_id IN ({placeholders}) LIMIT 1",
                (*photo_ids, *photo_ids),
            ).fetchone():
                raise DomainError("A selected upload is already attached to an item. Choose photos for this receipt.", 409)
            values["found_report_id"] = data.get("found_report_id") or None
            if values["found_report_id"]:
                report = self._row(conn, "found_reports", values["found_report_id"])
                if report["status"] != "awaiting_turn_in":
                    raise DomainError("This found report has already been received.")
                conn.execute("UPDATE found_reports SET status='received' WHERE id=?", (report["id"],))
                self._notify(conn, report["finder_id"], "CSA received the item you turned in.")
            keys = list(values)
            cursor = conn.execute(f"INSERT INTO items(recorded_by,{','.join(keys)}) VALUES({','.join('?' for _ in range(len(keys)+1))})",
                                  (admin.id, *[values[k] for k in keys]))
            result = self._row(conn, "items", cursor.lastrowid)
            conn.executemany("INSERT INTO item_photos(item_id,upload_id,position) VALUES(?,?,?)",
                             ((result["id"], photo_id, position) for position, photo_id in enumerate(extra_ids, 1)))
            AuditLog(conn).record(admin, "ITEM_RECEIVED", f"Item {result['id']}; physical turn-in confirmed")
            self._run_matching(conn)
            return submission.save(result, "id", "status")

    def inventory_reference(self, staff, item_id):
        self._guard(staff, "view_inventory")
        with self.db.connect() as conn:
            return self._row(conn, "items", item_id)["id"]

    def export_inventory(self, staff):
        staff = self._guard(staff, "view_inventory")

        def cell(value):
            text = str(value or "")
            return "'" + text if text.lstrip().startswith(("=", "+", "-", "@")) or text.startswith(("\r", "\n", "\t")) else text

        with self._tx() as conn:
            rows = conn.execute(
                "SELECT id,category,status,date_found,received_at FROM items ORDER BY id"
            ).fetchall()
            output = io.StringIO(newline="")
            writer = csv.writer(output)
            writer.writerow(("item_id", "category", "status", "date_found", "received_at"))
            writer.writerows(tuple(cell(value) for value in row) for row in rows)
            AuditLog(conn).record(staff, "INVENTORY_EXPORTED", f"{len(rows)} custody records")
            return {"csv": output.getvalue()}

    def expire_items(self, admin):
        admin = self._guard(admin, "expire_items")
        with self._tx() as conn:
            rows = conn.execute("SELECT * FROM items WHERE status='available' AND julianday('now')-julianday(received_at)>=unclaimed_after_days AND NOT EXISTS(SELECT 1 FROM claims c WHERE c.item_id=items.id AND c.status IN ('step1_pending','information_required','step2_pending','verified','approved'))").fetchall()
            for row in rows:
                model = Item(row["id"], row["status"])
                model.change_status("unclaimed")
                conn.execute("UPDATE items SET status=? WHERE id=?", (model.status, row["id"]))
                AuditLog(conn).record(admin, "ITEM_UNCLAIMED", f"Item {row['id']}; retention period elapsed")
            return {"expired": len(rows)}

    def authorize_upload(self, user, kind, claim_id=None):
        if kind == "item_photo":
            permission = "receive_item"
        elif kind in {"claimant_photo", "id_photo", "signature"}:
            permission = "approve_claim"
        else:
            permission = "report_lost"
        user = self._guard(user, permission)
        if kind not in {"report_photo", "item_photo", "claimant_photo", "id_photo", "signature"}:
            raise DomainError("Unknown upload purpose.")
        if kind in {"claimant_photo", "id_photo", "signature"}:
            with self.db.connect() as conn:
                claim = self._row(conn, "claims", claim_id)
                if claim["status"] not in {"step2_pending", "verified"} or not claim["in_person_consent"]:
                    raise DomainError("Start the office check after the online check, then take the photos.")
        return True

    def file_access(self, user, file_id):
        user = self._guard(user, "view_own")
        with self.db.connect() as conn:
            upload = self._row(conn, "uploads", file_id)
        if "view_hidden_photo" not in user.permissions() and not (upload["kind"] == "report_photo" and upload["owner_id"] == user.id):
            raise DomainError("Only CSA staff can open this photo.", 403)
        return upload
