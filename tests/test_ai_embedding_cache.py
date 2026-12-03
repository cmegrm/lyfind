"""Repeated comparisons reuse inference; changed photo files invalidate it."""
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from lyfind.matching import DinoAdapter


class EmbeddingCacheTests(unittest.TestCase):
    def test_dino_views_reused_and_changed_file_invalidates_cache(self):
        adapter = DinoAdapter(None, None)
        with tempfile.TemporaryDirectory() as folder:
            photo = Path(folder)/'photo.jpg'
            photo.write_bytes(b'test')
            with patch('lyfind.vision_prep.read_photo', return_value=object()), \
                 patch('lyfind.vision_prep.photo_views', return_value=[1, 2, 3]), \
                 patch.object(adapter, '_embed_rgb', return_value=(1.0, 0.0)) as encode:
                first = adapter.embed_image_views(photo)
                self.assertEqual(adapter.embed_image_views(photo), first)
                self.assertEqual(encode.call_count, 3)
                stat = photo.stat()
                os.utime(photo, ns=(stat.st_atime_ns, stat.st_mtime_ns+1000000))
                adapter.embed_image_views(photo)
                self.assertEqual(encode.call_count, 6)
