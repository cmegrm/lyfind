"""Exercise the form calendar's keyboard and selection handlers without a browser."""
import shutil
import subprocess
import unittest
from pathlib import Path


class CalendarControlTests(unittest.TestCase):
    @unittest.skipUnless(shutil.which("node"), "Node is needed for browser handler checks")
    def test_drafts_and_upload_progress(self):
        root = Path(__file__).resolve().parents[1]
        result = subprocess.run(
            ["node", str(root / "tests" / "phase1_controls.cjs")],
            cwd=root, capture_output=True, text=True, timeout=15,
        )
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

    @unittest.skipUnless(shutil.which("node"), "Node is needed for browser handler checks")
    def test_feedback_summary_links_and_clearing(self):
        root = Path(__file__).resolve().parents[1]
        result = subprocess.run(
            ["node", str(root / "tests" / "feedback_controls.cjs")],
            cwd=root, capture_output=True, text=True, timeout=15,
        )
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

    @unittest.skipUnless(shutil.which("node"), "Node is needed for browser handler checks")
    def test_keyboard_bounds_selection_and_dialog_isolation(self):
        root = Path(__file__).resolve().parents[1]
        result = subprocess.run(
            ["node", str(root / "tests" / "calendar_controls.cjs")],
            cwd=root, capture_output=True, text=True, timeout=15,
        )
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
