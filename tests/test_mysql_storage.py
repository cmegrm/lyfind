"""MySQL dialect/row contract checks that do not need a running database."""
import unittest
from lyfind.mysql_database import Row, sql_for_mysql
from lyfind.mysql_schema import table_ddl, trigger_definitions


class MySQLContractTests(unittest.TestCase):
    def test_original_werkzeug_scrypt_passwords_remain_usable(self):
        from lyfind.users import check_password
        encoded = ('scrypt:32768:8:1$FixedTestSaltOnly$'
                   'b125c2ea028ed09135d409142c654cf5c6564194ff6c8248ba4e0452ba8506893'
                   '4ac0d09f762a50f48144f35f0bd4f41018401a747ba13ee041d1d12be960bd0')
        self.assertTrue(check_password('Migration Test 123!', encoded))
        self.assertFalse(check_password('Wrong password', encoded))
        self.assertFalse(check_password('Migration Test 123!', encoded.replace('32768', '1073741824')))
        self.assertFalse(check_password('Migration Test 123!', 'scrypt:invalid$bad$bad'))

    def test_rows_support_named_positional_and_csv_access(self):
        row = Row(id=4, category='electronics')
        self.assertEqual(row[0], 4)
        self.assertEqual(row['category'], 'electronics')
        self.assertEqual(tuple(row), (4, 'electronics'))
        self.assertEqual(dict(row), {'id': 4, 'category': 'electronics'})

    def test_translation_preserves_literals_and_parameterizes_values(self):
        sql = "SELECT * FROM users WHERE email=? AND name='users ? matches'"
        self.assertEqual(sql_for_mysql(sql, 'lyfind_'), "SELECT * FROM `lyfind_users` WHERE email=%s AND name='users ? matches'")

    def test_account_claim_count_keeps_its_api_field_name(self):
        query = "SELECT (SELECT COUNT(*) FROM claims c WHERE c.claimant_id=u.id) AS claims FROM users u"
        self.assertEqual(sql_for_mysql(query, 'lyfind_'),
                         "SELECT (SELECT COUNT(*) FROM `lyfind_claims` c WHERE c.claimant_id=u.id) AS claims FROM `lyfind_users` u")

    def test_time_formats_do_not_collide_with_connector_placeholders(self):
        sql = "SELECT COUNT(*) FROM users WHERE id=? AND created_at >= strftime('%Y-%m-%dT%H:%M:%SZ','now','-1 day')"
        self.assertEqual(sql_for_mysql(sql, 'lyfind_').count('%s'), 1)

    def test_conditional_indexes_and_safeguards_are_preserved(self):
        claims = table_ddl('claims', 'lyfind_')
        self.assertIn('UNIQUE KEY `active_item`', claims)
        self.assertIn('UNIQUE KEY `released_item`', claims)
        self.assertIn('UNIQUE KEY `open_claim`', table_ddl('claim_information', 'lyfind_'))
        self.assertEqual(len(list(trigger_definitions('lyfind_'))), 5)


if __name__ == '__main__':
    unittest.main()
