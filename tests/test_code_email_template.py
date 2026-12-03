import os
import unittest
from types import SimpleNamespace
from unittest.mock import patch
from lyfind.auth import AuthService

class EmailTemplateTests(unittest.TestCase):
    def test_html_and_plain_alternatives_include_code_and_expiry(self):
        with patch.dict(os.environ, {'SMTP_HOST':'mail.example', 'SMTP_FROM':'csa@example.org', 'SMTP_USER':'', 'SMTP_SSL':'0'}), patch('lyfind.auth.smtplib.SMTP') as smtp:
            AuthService._send_email(SimpleNamespace(code_minutes=10), 'visitor@example.org', '012345')
            message=smtp.return_value.send_message.call_args.args[0]
        self.assertEqual(message.get_content_type(),'multipart/alternative')
        self.assertIn('012345',message.get_body(preferencelist=('plain',)).get_content())
        html=message.get_body(preferencelist=('html',)).get_content()
        self.assertIn('012345',html)
        self.assertIn('10 minutes',html)
        self.assertNotIn('<script',html)
