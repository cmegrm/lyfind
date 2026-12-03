"""Holding periods are whole days with a one-month maximum."""
import os
import unittest
from unittest.mock import patch
from lyfind.workflows.inventory import holding_days, default_holding_days


class HoldingDaysTests(unittest.TestCase):
    def test_allowed_boundaries(self):
        for value in (1, 30, "1", "30"):
            self.assertEqual(holding_days(value), int(value))

    def test_invalid_configuration_falls_back_to_one_month(self):
        for value in ("340", "0", "1.5", ""):
            with self.subTest(value=value), patch.dict(os.environ, {"UNCLAIMED_DAYS": value}):
                self.assertEqual(default_holding_days(), 30)
