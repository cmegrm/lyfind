import json
from pathlib import Path
import tempfile
from types import SimpleNamespace
import unittest

from lyfind.mysql_database import SCHEMA_VERSION, TABLES
from lyfind.recovery import file_manifest, restore_snapshot


class RecoverySafetyTests(unittest.TestCase):
    def test_rejects_live_namespace_before_reading_any_files(self):
        with self.assertRaisesRegex(ValueError, 'isolated'):
            restore_snapshot(SimpleNamespace(prefix='lyfind_'), '/absent', '/absent')

    def test_rejects_incomplete_snapshot_and_tampered_uploads(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            db = SimpleNamespace(prefix='lyfind_restore_test_')
            snapshot = root / 'mysql-data.json'
            payload = dict(backend='mysql', schema_version=SCHEMA_VERSION, tables={})
            snapshot.write_text(json.dumps(payload))
            with self.assertRaisesRegex(ValueError, 'every application table'):
                restore_snapshot(db, root, root / 'destination')
            payload['tables'] = {t: [] for t in TABLES}
            source = root / 'uploads'
            source.mkdir()
            (source / 'evidence.txt').write_text('original fixture')
            payload['upload_manifest'] = file_manifest(source)
            snapshot.write_text(json.dumps(payload))
            (source / 'evidence.txt').write_text('changed fixture')
            with self.assertRaisesRegex(ValueError, 'checksum'):
                restore_snapshot(db, root, root / 'destination')
            self.assertFalse((root / 'destination').exists())

    def test_existing_upload_destination_is_preserved(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            (root / 'mysql-data.json').write_text(json.dumps(dict(
                backend='mysql', schema_version=SCHEMA_VERSION, tables={t: [] for t in TABLES})))
            dest = root / 'keep'
            dest.mkdir()
            (dest / 'kept.txt').write_text('keep')
            with self.assertRaisesRegex(ValueError, 'absent'):
                restore_snapshot(SimpleNamespace(prefix='lyfind_restore_test_'), root, dest)
            self.assertEqual((dest / 'kept.txt').read_text(), 'keep')
