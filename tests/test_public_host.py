import os
import unittest
from unittest.mock import patch
from lyfind.web import host_is_allowed

class PublicHostTests(unittest.TestCase):
    def test_only_explicit_public_hosts_are_allowed(self):
        with patch.dict(os.environ, {'LYFIND_ALLOWED_HOSTS':'lyfind.example.org', 'RENDER_EXTERNAL_HOSTNAME':''}):
            self.assertTrue(host_is_allowed('lyfind.example.org', '0.0.0.0'))
            self.assertFalse(host_is_allowed('evil.example.org', '0.0.0.0'))
            self.assertFalse(host_is_allowed('lyfind.example.org.evil.test', '0.0.0.0'))

    def test_render_hostname_and_local_access(self):
        with patch.dict(os.environ, {'LYFIND_ALLOWED_HOSTS':'', 'RENDER_EXTERNAL_HOSTNAME':'lyfind-test.onrender.com'}):
            self.assertTrue(host_is_allowed('lyfind-test.onrender.com', '0.0.0.0'))
            self.assertTrue(host_is_allowed('127.0.0.1:10000', '0.0.0.0'))
            self.assertFalse(host_is_allowed('another.onrender.com', '0.0.0.0'))
