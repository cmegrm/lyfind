"""Replacement delivery must not invalidate a code when SMTP fails."""
import smtplib
from unittest.mock import patch
from test_security import Base

class CodeDeliveryRetryTests(Base):
    def test_failed_school_resend_preserves_previous_code(self):
        email = '2024-1-20001@lpunetwork.edu.ph'
        status, reply = self.call('/api/auth/school/request', {'email': email})
        self.assertEqual(status, 200)
        code = reply['data']['demo_code']
        self.app.auth.resend_seconds = 0
        self.app.auth.smtp_enabled = True
        with patch.object(self.app.auth, '_send_email', side_effect=smtplib.SMTPException('offline')):
            self.assertEqual(self.call('/api/auth/school/request', {'email': email})[0], 503)
        self.assertEqual(self.call('/api/auth/school/verify', {'email': email, 'code': code})[0], 200)

    def test_failed_guest_resend_preserves_previous_code(self):
        email = 'visitor@example.org'
        status, reply = self.call('/api/auth/register', {'email': email})
        self.assertEqual(status, 200, reply)
        code = reply['data']['demo_code']
        self.app.auth.resend_seconds = 0
        self.app.auth.smtp_enabled = True
        with patch.object(self.app.auth, '_send_email', side_effect=smtplib.SMTPException('offline')):
            self.assertEqual(self.call('/api/auth/register/resend', {'email': email})[0], 503)
        self.assertEqual(self.call('/api/auth/register/verify', {'email': email, 'code': code})[0], 200)
