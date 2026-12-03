"""Text-based file storage for readable LyFind lost-item report records.

Kept separate from the web interface layer (lyfind/web.py).
Uses `with` and UTF-8 encoding for write ('w'), append ('a'), and read ('r') modes,
and handles FileNotFoundError and PermissionError safely without crashing the app.
"""
from datetime import datetime, timezone
from pathlib import Path

HEADER_LINE = "# LyFind Lost-Item Report Records (UTF-8 Text Log)"


def format_lost_report_line(record):
    """Format one lost-report dictionary into a single readable text line."""
    timestamp = str(record.get("created_at") or datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"))
    report_id = record.get("id", "-")
    category = str(record.get("category") or "other").strip()
    color = str(record.get("color") or "Unknown").strip()
    brand = str(record.get("brand") or "Unknown").strip()
    place = str(record.get("place") or "Unknown").strip()
    description = " ".join(str(record.get("description") or "").split())
    return (
        f"[{timestamp}] Report #{report_id} | Category: {category} | "
        f"Color: {color} | Brand: {brand} | Place: {place} | Description: {description}"
    )


class LostReportFileStore:
    """Stores and retrieves human-readable lost-report records in a plain text file."""

    def __init__(self, path):
        self.path = Path(path)

    def write_records(self, records):
        """Overwrite ('w') the text file with a fresh header and full list of records.

        Overwriting is appropriate when initializing a brand-new log or rebuilding
        a clean snapshot directly from the database.
        """
        try:
            self.path.parent.mkdir(parents=True, exist_ok=True)
            with open(self.path, "w", encoding="utf-8") as handle:
                handle.write(HEADER_LINE + "\n")
                for record in records:
                    handle.write(format_lost_report_line(record) + "\n")
            return {
                "ok": True,
                "mode": "w",
                "count": len(records),
                "path": str(self.path),
                "message": f"Wrote {len(records)} record(s) to {self.path.name}.",
            }
        except PermissionError:
            return {
                "ok": False,
                "mode": "w",
                "count": 0,
                "error": f"Permission denied: cannot write to '{self.path.name}'. Check file or folder permissions.",
            }
        except OSError as error:
            return {
                "ok": False,
                "mode": "w",
                "count": 0,
                "error": f"Could not write to '{self.path.name}': {error}",
            }

    def append_record(self, record):
        """Append ('a') one new readable record to the end of the text file without erasing older entries."""
        try:
            self.path.parent.mkdir(parents=True, exist_ok=True)
            needs_header = not self.path.exists() or self.path.stat().st_size == 0
            with open(self.path, "a", encoding="utf-8") as handle:
                if needs_header:
                    handle.write(HEADER_LINE + "\n")
                handle.write(format_lost_report_line(record) + "\n")
            return {
                "ok": True,
                "mode": "a",
                "path": str(self.path),
                "message": f"Appended report #{record.get('id', '-')} to {self.path.name}.",
            }
        except PermissionError:
            return {
                "ok": False,
                "mode": "a",
                "error": f"Permission denied: cannot append to '{self.path.name}'. Check file or folder permissions.",
            }
        except OSError as error:
            return {
                "ok": False,
                "mode": "a",
                "error": f"Could not append to '{self.path.name}': {error}",
            }

    def read_records(self):
        """Read ('r') all saved readable records from the text file."""
        try:
            with open(self.path, "r", encoding="utf-8") as handle:
                lines = [
                    line.strip()
                    for line in handle
                    if line.strip() and not line.startswith("#")
                ]
            return {
                "ok": True,
                "mode": "r",
                "count": len(lines),
                "records": lines,
                "path": str(self.path),
            }
        except FileNotFoundError:
            return {
                "ok": False,
                "mode": "r",
                "count": 0,
                "records": [],
                "error": f"Record file '{self.path.name}' was not found. Save or append a record first.",
            }
        except PermissionError:
            return {
                "ok": False,
                "mode": "r",
                "count": 0,
                "records": [],
                "error": f"Permission denied: cannot read '{self.path.name}'. Check file or folder permissions.",
            }
        except OSError as error:
            return {
                "ok": False,
                "mode": "r",
                "count": 0,
                "records": [],
                "error": f"Could not read '{self.path.name}': {error}",
            }
