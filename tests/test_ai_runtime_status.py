"""AI health reports degradation without exposing local paths or secrets."""
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from lyfind.ai_runtime import LocalAI


class AIRuntimeStatusTests(unittest.TestCase):
    def test_missing_models_report_typed_fallback_and_recovery_command(self):
        with tempfile.TemporaryDirectory() as folder, patch.dict(os.environ, {'ENABLE_AI':'1'}), \
             patch('lyfind.ai_runtime.CLIP_DIR', Path(folder)/'clip'), \
             patch('lyfind.ai_runtime.DINO_DIR', Path(folder)/'dino'):
            engine = LocalAI()
            self.assertIsNone(engine.prepare())
            state = engine.status()
            self.assertFalse(state['ready'])
            self.assertTrue(state['degraded'])
            self.assertEqual(state['method'], 'typed_details')
            self.assertEqual(set(state['model_errors']), {'clip','dinov2'})
            self.assertNotIn(folder, str(state))

    def test_explicitly_disabled_does_not_try_loading_models(self):
        with patch.dict(os.environ, {'ENABLE_AI':'0'}), patch.object(LocalAI, '_load_clip') as load:
            engine = LocalAI()
            self.assertIsNone(engine.prepare())
            load.assert_not_called()
            self.assertIn('disabled', engine.status()['reason'])
