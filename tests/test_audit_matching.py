"""Regression cases for contradictions, local descriptions and model recovery."""
import tempfile
import unittest
from pathlib import Path
from unittest.mock import MagicMock, patch

from lyfind.ai_runtime import model_files_ready
from lyfind.matching import TypedDetailsMatchingService, compare_colors, compare_identifiers, compare_words, spoken
from lyfind.workflows.matching import lower_candidates
from scripts.ai import install_model


class MatchingAuditTests(unittest.TestCase):
    def setUp(self):
        self.owner = dict(category='electronics', description='Apple iPhone 13', color='black', brand='Apple',
                          place='Library', date_lost='2026-12-01', identifying_marks='Serial: AB-123456')
        self.item = dict(self.owner, date_found='2026-12-01', private_details='S/N AB123456')

    def test_identifiers_are_explicit_normalized_and_private(self):
        self.assertEqual(compare_identifiers(self.owner, self.item), 'compatible')
        other = dict(self.item, private_details='Serial number: AB999999')
        result = TypedDetailsMatchingService().evaluate(self.owner, other)
        self.assertEqual(result['metadata']['identifiers'], 'different')
        self.assertLess(result['total'], 60)
        self.assertEqual(lower_candidates([(1, result)], 1, 5), [])
        self.assertNotIn('AB999999', str(result))
        self.assertNotIn('AB123456', str(result))
        for note in ('IMEI ends in 1234', 'Serial: Unknown', 'Serial number not provided', 'Bought in 2026'):
            with self.subTest(note=note):
                self.assertEqual(compare_identifiers(self.owner, dict(self.item, private_details=note)), 'unknown')

    def test_multiple_imeis_allow_a_shared_full_identifier(self):
        owner = dict(self.owner, identifying_marks='IMEI:123456789012345; IMEI:123456789012346')
        item = dict(self.item, private_details='IMEI 123456789012346')
        self.assertEqual(compare_identifiers(owner, item), 'compatible')

    def test_hard_model_conflicts_never_enter_the_lower_review_queue(self):
        result = TypedDetailsMatchingService().evaluate(self.owner, dict(self.item, description='iPhone14'))
        self.assertEqual(result['metadata']['models'], 'different')
        self.assertEqual(lower_candidates([(1, result)], 1, 5), [])
        ordinary = dict(result, cap=69, total=56, metadata={})
        self.assertEqual(lower_candidates([(1, ordinary)], 55, 5), [(1, ordinary)])

    def test_local_color_and_object_words_match_english_without_changing_input(self):
        owner = {'description': 'itim na payong', 'color': 'itim', 'category': 'other'}
        self.assertEqual(compare_colors(owner['color'], 'Black'), (1.0, 'same'))
        self.assertGreater(compare_words(owner['description'], 'black umbrella'), .8)
        self.assertIn('black na umbrella', spoken(owner))
        self.assertEqual(owner['description'], 'itim na payong')
        self.assertGreater(compare_words('itim na sapatos', 'black shoes'), .8)
        self.assertGreater(compare_words('salamin', 'glasses'), .8)


class EvaluationAuditTests(unittest.TestCase):
    def test_precision_is_pooled_and_not_claimed_without_predictions(self):
        from scripts.eval_matching import COUNTS, combine, summarize
        empty = dict.fromkeys(COUNTS, 0)
        self.assertIsNone(summarize(empty)['strong_precision'])
        first = dict(empty, reports=10, strong_pairs=9, strong_true=9)
        second = dict(empty, reports=10, strong_pairs=1, strong_false=1)
        self.assertEqual(combine([first, second])['strong_precision'], .9)


class DatabaseHealthAuditTests(unittest.TestCase):
    def test_missing_column_is_reported_without_running_broken_queries(self):
        from lyfind.mysql_database import MySQLDatabase, SCHEMA_VERSION
        from lyfind.mysql_schema import metadata
        db = MySQLDatabase(dict(host='unused',port=3306,database='unused',user='unused',password='unused'))
        conn = MagicMock()
        columns = [('lyfind_' + table, row[1]) for table, info in metadata().items() for row in info['columns']]
        columns.extend([('lyfind_schema_version','id'),('lyfind_schema_version','version')])
        conn._raw_execute.return_value.fetchall.return_value = [pair for pair in columns if pair != ('lyfind_matches','score_details')]
        with patch.object(db, 'connect') as connect:
            connect.return_value.__enter__.return_value = conn
            result = db.check()
        self.assertFalse(result['ok'])
        self.assertIn('matches: missing columns score_details', result['problems'])
        conn.execute.assert_not_called()

    def test_complete_schema_and_references_pass(self):
        from lyfind.mysql_database import MySQLDatabase, SCHEMA_VERSION
        from lyfind.mysql_schema import metadata
        db = MySQLDatabase(dict(host='unused',port=3306,database='unused',user='unused',password='unused'))
        conn = MagicMock()
        columns = [('lyfind_' + table, row[1]) for table, info in metadata().items() for row in info['columns']]
        columns.extend([('lyfind_schema_version','id'),('lyfind_schema_version','version')])
        conn._raw_execute.return_value.fetchall.return_value = columns
        conn._raw_execute.return_value.fetchone.return_value = (SCHEMA_VERSION,)
        conn.execute.return_value.fetchone.return_value = (0,)
        with patch.object(db, 'connect') as connect:
            connect.return_value.__enter__.return_value = conn
            self.assertTrue(db.check()['ok'])


class ModelRecoveryTests(unittest.TestCase):
    def test_config_only_and_empty_weights_are_not_ready(self):
        with tempfile.TemporaryDirectory() as folder:
            target = Path(folder)
            (target / 'modules.json').write_text('[]')
            self.assertFalse(model_files_ready(target, 'modules.json'))
            weight = target / 'model.safetensors'
            weight.touch()
            self.assertFalse(model_files_ready(target, 'modules.json'))
            weight.write_bytes(b'fixture')
            self.assertTrue(model_files_ready(target, 'modules.json'))

    def test_prepared_replacement_recovers_an_incomplete_folder(self):
        with tempfile.TemporaryDirectory() as folder:
            target, staging = Path(folder) / 'model', Path(folder) / 'staging'
            target.mkdir(); staging.mkdir()
            (target / 'old-config').write_text('preserved until ready')
            (staging / 'weight').write_bytes(b'prepared')
            install_model(staging, target)
            self.assertEqual((target / 'weight').read_bytes(), b'prepared')
            self.assertFalse(staging.exists())

    def test_failed_replacement_restores_the_original_folder(self):
        with tempfile.TemporaryDirectory() as folder:
            target, staging = Path(folder) / 'model', Path(folder) / 'staging'
            target.mkdir(); staging.mkdir()
            (target / 'old-config').write_text('keep this')
            rename = Path.rename
            def fail_staging(path, destination):
                if path == staging:
                    raise OSError('fixture disk error')
                return rename(path, destination)
            with patch.object(Path, 'rename', fail_staging), self.assertRaises(OSError):
                install_model(staging, target)
            self.assertEqual((target / 'old-config').read_text(), 'keep this')
