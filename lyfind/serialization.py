"""JSON object serialization and reconstruction for LyFind Claim objects.

Kept separate from the web interface layer (lyfind/web.py).
Uses explicit JSON conversion (no pickle) and rejects invalid/malformed records safely.
"""
import json
from pathlib import Path

from lyfind.domain import Claim, InvalidStateChange


class ClaimJsonStore:
    """Saves and restores Claim domain objects using plain UTF-8 JSON."""

    def __init__(self, path):
        self.path = Path(path)

    def save_claims(self, claims):
        """Convert Claim objects to plain dicts and save them as UTF-8 JSON."""
        try:
            if any(not isinstance(claim, Claim) for claim in claims):
                return {
                    "ok": False,
                    "count": 0,
                    "error": "Only Claim objects can be saved.",
                }
            payload = [claim.to_dict() for claim in claims]
            self.path.parent.mkdir(parents=True, exist_ok=True)
            with open(self.path, "w", encoding="utf-8") as handle:
                json.dump(payload, handle, indent=2)
            return {
                "ok": True,
                "format": "json",
                "count": len(payload),
                "path": str(self.path),
                "message": f"Saved {len(payload)} claim object(s) to {self.path.name}.",
            }
        except PermissionError:
            return {
                "ok": False,
                "count": 0,
                "error": f"Permission denied: cannot write to '{self.path.name}'.",
            }
        except OSError as error:
            return {
                "ok": False,
                "count": 0,
                "error": f"Could not save '{self.path.name}': {error}",
            }

    def load_claims(self):
        """Read UTF-8 JSON and rebuild validated Claim objects."""
        try:
            with open(self.path, "r", encoding="utf-8") as handle:
                raw = json.load(handle)
            if not isinstance(raw, list):
                raise ValueError("Saved claim data must be a JSON list.")
            restored = [Claim.from_dict(entry) for entry in raw]
            return {
                "ok": True,
                "format": "json",
                "count": len(restored),
                "claims": restored,
                "path": str(self.path),
            }
        except FileNotFoundError:
            return {
                "ok": False,
                "count": 0,
                "claims": [],
                "error": f"File '{self.path.name}' was not found.",
            }
        except json.JSONDecodeError:
            return {
                "ok": False,
                "count": 0,
                "claims": [],
                "error": f"Malformed JSON in '{self.path.name}'. Could not restore claim objects.",
            }
        except (ValueError, TypeError, InvalidStateChange) as error:
            return {
                "ok": False,
                "count": 0,
                "claims": [],
                "error": f"Invalid claim record in '{self.path.name}': {error}",
            }
        except PermissionError:
            return {
                "ok": False,
                "count": 0,
                "claims": [],
                "error": f"Permission denied: cannot read '{self.path.name}'.",
            }
        except OSError as error:
            return {
                "ok": False,
                "count": 0,
                "claims": [],
                "error": f"Could not read '{self.path.name}': {error}",
            }
