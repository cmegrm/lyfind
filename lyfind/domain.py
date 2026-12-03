"""Protected domain state independent of the HTTP and database layers."""
from lyfind.users import DomainError


class InvalidStateChange(DomainError):
    pass


class Item:
    _ALLOWED = {"available": {"under_verification", "unclaimed"},
                "under_verification": {"available", "released"},
                "released": set(), "unclaimed": set()}

    def __init__(self, item_id, status="available"):
        if status not in self._ALLOWED:
            raise InvalidStateChange("That item status is not used.")
        self.item_id = item_id
        self.__status = status

    @property
    def status(self):
        return self.__status

    def change_status(self, new_status):
        if new_status not in self._ALLOWED[self.__status]:
            raise InvalidStateChange("This item cannot skip or repeat a step.")
        self.__status = new_status


class Claim:
    _NEXT = {"step1_pending": {"step2_pending", "information_required", "rejected", "canceled"},
             "information_required": {"step1_pending", "rejected", "canceled"},
             "step2_pending": {"verified", "rejected", "canceled"},
             "verified": {"approved", "rejected", "canceled"},
             "approved": {"released", "canceled"}, "rejected": set(), "canceled": set(), "released": set()}

    def __init__(self, claim_id, status="step1_pending", consent=False):
        if status not in self._NEXT:
            raise InvalidStateChange("That claim status is not used.")
        self.claim_id = claim_id
        self.__status, self.__consent = status, bool(consent)

    @property
    def status(self):
        return self.__status

    @property
    def consent(self):
        return self.__consent

    def record_consent(self):
        if self.__status != "step2_pending":
            raise InvalidStateChange("Start the office check after the online check.")
        self.__consent = True

    def advance(self, status):
        if status not in self._NEXT[self.__status]:
            raise InvalidStateChange("This claim cannot skip a step.")
        if status in {"verified", "approved", "released"} and not self.__consent:
            raise InvalidStateChange("Start the office check before this step.")
        self.__status = status

    def to_dict(self):
        """Export only essential claim state needed to rebuild the object."""
        return {
            "claim_id": self.claim_id,
            "status": self.__status,
            "consent": self.__consent,
        }

    @classmethod
    def from_dict(cls, data):
        """Reconstruct a validated Claim object from parsed JSON data."""
        if not isinstance(data, dict):
            raise ValueError("Invalid serialized claim record.")
        claim_id = data.get("claim_id")
        status = data.get("status")
        consent = data.get("consent")
        if isinstance(claim_id, bool) or not isinstance(claim_id, int) or claim_id < 1:
            raise ValueError("Invalid claim_id in serialized claim record.")
        if not isinstance(status, str):
            raise ValueError("Invalid status in serialized claim record.")
        if not isinstance(consent, bool):
            raise ValueError("Invalid consent flag in serialized claim record.")
        return cls(claim_id=claim_id, status=status, consent=consent)
