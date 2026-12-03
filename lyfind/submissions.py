"""Keep a write and its retry receipt in the same SQLite transaction."""
import hashlib
import json
import re

from lyfind.users import DomainError


class Submission:
    def __init__(self, conn, user, operation, data):
        self.conn = conn
        self.result = None
        key = data.get("submission_id")
        self.scope = None
        if key is None:
            return  # Existing API callers can still submit without a receipt.
        if not isinstance(key, str) or not re.fullmatch(r"[0-9a-f]{32}", key):
            raise DomainError("This submission reference is invalid. Reopen the form and try again.")
        body = {name: value for name, value in data.items() if name != "submission_id"}
        self.digest = hashlib.sha256(json.dumps(body, sort_keys=True, separators=(",", ":")).encode()).hexdigest()
        self.scope = (user.id, operation, key)
        saved = conn.execute(
            "SELECT payload_hash, receipt FROM submission_receipts "
            "WHERE user_id=? AND operation=? AND submission_id=?", self.scope
        ).fetchone()
        if saved:
            if saved["payload_hash"] != self.digest:
                raise DomainError("This submission was already saved. Check the latest record before starting a new submission.", 409)
            self.result = json.loads(saved["receipt"])

    def save(self, result, *fields):
        if self.scope is None:
            return result
        # Keep a minimal acknowledgement. Never duplicate answers, notes or images.
        receipt = {field: result[field] for field in fields}
        self.conn.execute(
            "INSERT INTO submission_receipts(user_id,operation,submission_id,payload_hash,receipt) VALUES(?,?,?,?,?)",
            (*self.scope, self.digest, json.dumps(receipt)),
        )
        return receipt

    def forget(self, conn):
        if self.scope is not None:
            conn.execute("DELETE FROM submission_receipts WHERE user_id=? AND operation=? AND submission_id=?", self.scope)
