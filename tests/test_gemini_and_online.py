"""Tests for Gemini AI matching, match caching, online hosting, and WSGI endpoints."""
import io
import json
import os
import tempfile
import types
import unittest
from pathlib import Path
from unittest.mock import MagicMock, patch

from lyfind.ai_runtime import LocalAI
from lyfind.configuration import check_configuration
from lyfind.database import Database
from lyfind.domain import DomainError
from lyfind.gemini_matching import (
    DEFAULT_GEMINI_MODEL,
    GeminiClientAdapter,
    GeminiMatchingService,
    resolve_gemini_model,
)
from lyfind.matching import MatchingServiceFactory
from lyfind.seed import sample_image, seed_demo
from lyfind.services import Service
from lyfind.users import User
from lyfind.web import Application, client_ip, host_is_allowed
from wsgi import make_wsgi_app


class GeminiMatchingTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.photo_a = self.root / "owner.png"
        self.photo_b = self.root / "office.png"
        self.photo_a.write_bytes(sample_image())
        self.photo_b.write_bytes(sample_image())

    def test_resolve_model_replaces_deprecated_models(self):
        self.assertEqual(resolve_gemini_model(""), DEFAULT_GEMINI_MODEL)
        self.assertEqual(resolve_gemini_model("gemini-2.5-flash"), DEFAULT_GEMINI_MODEL)
        self.assertEqual(resolve_gemini_model("gemini-2.0-flash"), DEFAULT_GEMINI_MODEL)
        self.assertEqual(resolve_gemini_model("gemini-1.5-pro"), DEFAULT_GEMINI_MODEL)
        self.assertEqual(resolve_gemini_model("gemini-3.5-flash-lite"), "gemini-3.5-flash-lite")

    def test_gemini_adapter_evaluates_with_store_false_and_kenneth_schema(self):
        client = MagicMock()
        client.interactions.create.return_value = types.SimpleNamespace(
            output_text=json.dumps({
                "description_similarity": 0.92,
                "photo_similarity": 0.90,
                "same_physical_item": True,
                "summary": "Both records describe the same green backpack with a yellow star keychain.",
            })
        )
        adapter = GeminiClientAdapter(api_key="test-key", model="gemini-4-hydrogen", client=client)
        matcher = MatchingServiceFactory.create(ai_available=True, embedder=adapter)
        self.assertIsInstance(matcher, GeminiMatchingService)
        report = dict(
            category="bags",
            description="green backpack",
            identifying_marks="yellow star keychain",
            color="Green",
            brand="Campus",
            place="Library",
            date_lost="2026-11-01",
            photo_path=str(self.photo_a),
        )
        item = dict(
            category="bags",
            description="green canvas backpack",
            private_details="yellow star keychain inside",
            color="Green",
            brand="Campus",
            place="Library",
            date_found="2026-11-02",
            photo_path=str(self.photo_b),
        )
        details = matcher.evaluate(report, item)
        self.assertEqual(details["method"], "gemini_ai")
        self.assertEqual(details["level"], "strong")
        self.assertGreaterEqual(details["total"], 80)
        self.assertEqual(details["photo_source"], "owner_photo")
        self.assertIn("yellow star keychain", details["note"])
        self.assertIn("contributions", details)
        self.assertEqual(len(details["reasons"]), 8)

        kwargs = client.interactions.create.call_args.kwargs
        self.assertEqual(kwargs["model"], "gemini-4-hydrogen")
        self.assertFalse(kwargs["store"])
        self.assertEqual(kwargs["response_format"]["mime_type"], "application/json")
        image_blocks = [part for part in kwargs["input"] if part["type"] == "image"]
        self.assertEqual(len(image_blocks), 2)
        self.assertIn("yellow star keychain", kwargs["input"][0]["text"])

    def test_gemini_lookalike_photo_cannot_reach_strong(self):
        client = MagicMock()
        client.interactions.create.return_value = types.SimpleNamespace(
            output_text=json.dumps({
                "description_similarity": 0.85,
                "photo_similarity": 0.72,
                "same_physical_item": False,
                "summary": "Both are black backpacks, but strap stitching and zippers differ.",
            })
        )
        adapter = GeminiClientAdapter(api_key="test-key", client=client)
        matcher = GeminiMatchingService(adapter)
        report = dict(
            category="bags",
            description="black backpack",
            color="Black",
            brand="Campus",
            place="Library",
            date_lost="2026-11-01",
            photo_path=str(self.photo_a),
        )
        item = dict(report, date_found="2026-11-02", photo_path=str(self.photo_b))
        details = matcher.evaluate(report, item)
        self.assertEqual(details["level"], "possible")
        self.assertLess(details["total"], 80)

    def test_category_mismatch_never_calls_gemini(self):
        client = MagicMock()
        adapter = GeminiClientAdapter(api_key="test-key", client=client)
        matcher = GeminiMatchingService(adapter)
        details = matcher.evaluate(
            dict(category="bags", description="bag", date_lost="2026-11-01"),
            dict(category="phone", description="phone", date_found="2026-11-02"),
        )
        self.assertEqual((details["total"], details["level"]), (0.0, "hidden"))
        client.interactions.create.assert_not_called()

    def test_local_ai_uses_gemini_when_api_key_is_set(self):
        fake_client = MagicMock()
        with patch.dict(
            os.environ,
            {
                "ENABLE_AI": "1",
                "AI_PROVIDER": "auto",
                "GEMINI_API_KEY": "secret-key-test",
                "GEMINI_MODEL": "gemini-4-hydrogen",
            },
        ), patch("google.genai.Client", return_value=fake_client):
            ai = LocalAI()
            adapter = ai.prepare()
            self.assertIsNotNone(adapter)
            status = ai.status()
            self.assertEqual(status["method"], "gemini_ai")
            self.assertFalse(status["local_only"])
            self.assertFalse(status["degraded"])
            self.assertIn("Gemini", status["model"])


class GeminiCachingTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.db = Database(self.root / "cache.sqlite3")
        self.db.initialize()
        seed_demo(self.db, self.root / "uploads")

    def test_match_cache_prevents_duplicate_gemini_calls(self):
        fake_client = MagicMock()
        fake_client.interactions.create.return_value = types.SimpleNamespace(
            output_text=json.dumps({
                "description_similarity": 0.90,
                "photo_similarity": 0.88,
                "same_physical_item": True,
                "summary": "Matches description and photo.",
            })
        )
        service = Service(self.db, upload_dir=self.root / "uploads")
        service.ai.adapter = GeminiClientAdapter(api_key="test-key", client=fake_client)
        service.ai._method = "gemini_ai"
        service.ai._model_name = "Gemini (gemini-4-hydrogen)"
        service.ai._local_only = False
        service.ai.attempted = True

        with self.db.connect() as conn:
            admin = User.from_row(conn.execute("SELECT * FROM users WHERE role='admin' LIMIT 1").fetchone())

        first = service.run_matching(admin)
        first_calls = fake_client.interactions.create.call_count
        self.assertGreater(first_calls, 0)
        self.assertGreater(first["count"], 0)

        # Running matching again with unchanged items/reports must hit ai_match_cache (0 new API calls)
        second = service.run_matching(admin)
        self.assertEqual(fake_client.interactions.create.call_count, first_calls)
        self.assertEqual(second["count"], first["count"])
        with self.db.connect() as conn:
            cached_rows = conn.execute("SELECT COUNT(*) FROM ai_match_cache WHERE method='gemini_ai'").fetchone()[0]
            self.assertEqual(cached_rows, first_calls)


class OnlineHostingAndWsgiTests(unittest.TestCase):
    def test_allowed_hosts_unblocks_configured_public_domains(self):
        with patch.dict(
            os.environ,
            {
                "ALLOWED_HOSTS": "",
                "LYFIND_ALLOWED_HOSTS": "",
                "RENDER_EXTERNAL_HOSTNAME": "",
                "RAILWAY_PUBLIC_DOMAIN": "",
                "PYTHONANYWHERE_DOMAIN": "",
            },
        ):
            self.assertFalse(host_is_allowed("lyfind.pythonanywhere.com", "0.0.0.0"))
        with patch.dict(os.environ, {"ALLOWED_HOSTS": "lyfind.pythonanywhere.com,.onrender.com"}):
            self.assertTrue(host_is_allowed("lyfind.pythonanywhere.com", "0.0.0.0"))
            self.assertTrue(host_is_allowed("school-app.onrender.com:443", "0.0.0.0"))
            self.assertFalse(host_is_allowed("evil.example", "0.0.0.0"))

    def test_trust_proxy_extracts_real_client_ip_only_when_enabled(self):
        handler = types.SimpleNamespace(
            client_address=("10.0.0.5", 12345),
            headers={"X-Forwarded-For": "203.0.113.42, 10.0.0.5"},
        )
        with patch.dict(os.environ, {"TRUST_PROXY": "0"}):
            self.assertEqual(client_ip(handler), "10.0.0.5")
        with patch.dict(os.environ, {"TRUST_PROXY": "1"}):
            self.assertEqual(client_ip(handler), "203.0.113.42")

    def test_configuration_checks_without_leaking_secrets(self):
        with patch.dict(os.environ, {"SMTP_PASSWORD": "super-secret-smtp", "GEMINI_API_KEY": "super-secret-gemini"}):
            status = check_configuration()
            self.assertNotIn("super-secret-smtp", str(status))
            self.assertNotIn("super-secret-gemini", str(status))

    def test_wsgi_serves_health_static_and_index(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            (root / "static").mkdir()
            (root / "static" / "index.html").write_text("<!doctype html><title>LyFind</title>", encoding="utf-8")
            (root / "static" / "glass.css").write_text("body{}", encoding="utf-8")
            (root / "static" / "theme.js").write_text("//theme", encoding="utf-8")
            with patch.dict(os.environ, {"ENABLE_AI": "0", "ALLOWED_HOSTS": "lyfind.pythonanywhere.com"}):
                db = Database(root / "w.sqlite3")
                db.initialize()
                app = Application(db, root, demo_mode=False)
                wsgi_callable = make_wsgi_app(app)

                captured = {}

                def start_response(status, headers):
                    captured["status"] = status
                    captured["headers"] = dict(headers)

                for route in ("/api/health", "/", "/glass.css", "/theme.js"):
                    body = b"".join(wsgi_callable({
                        "REQUEST_METHOD": "GET",
                        "PATH_INFO": route,
                        "QUERY_STRING": "",
                        "HTTP_HOST": "lyfind.pythonanywhere.com",
                        "REMOTE_ADDR": "127.0.0.1",
                        "wsgi.input": io.BytesIO(),
                    }, start_response))
                    self.assertTrue(captured["status"].startswith("200"), f"{route}: {captured['status']}")
                    if route == "/api/health":
                        parsed = json.loads(body)
                        self.assertTrue(parsed["ok"])
                        self.assertEqual(parsed["data"]["application"], "lyfind")


class GeminiPhotoFillTests(unittest.TestCase):
    def test_describe_photo_bytes_normalizes_gemini_json(self):
        fake_client = MagicMock()
        fake_client.interactions.create.return_value = types.SimpleNamespace(
            output_text=json.dumps({
                "category": "EARPHONES",
                "color": "white",
                "brand": "  Apple  ",
                "description": "White wireless earbuds charging case with smooth rounded lid.",
            })
        )
        adapter = GeminiClientAdapter(api_key="test-key", client=fake_client)
        result = adapter.describe_photo_bytes(sample_image())
        self.assertEqual(result["category"], "earphones")
        self.assertEqual(result["color"], "White")
        self.assertEqual(result["brand"], "Apple")
        self.assertIn("wireless earbuds", result["description"].lower())

    def test_application_describe_photo_handles_offline_and_success(self):
        import base64
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            db = Database(root / "ai.sqlite3")
            db.initialize()
            seed_demo(db, root / "uploads")
            app = Application(db, root, demo_mode=True)
            with db.connect() as conn:
                student = User.from_row(conn.execute("SELECT * FROM users WHERE role='student' LIMIT 1").fetchone())
            payload = {"content": base64.b64encode(sample_image()).decode("ascii")}
            with patch.dict(os.environ, {"GEMINI_API_KEY": ""}):
                with self.assertRaises(DomainError) as ctx:
                    app.describe_photo(student, payload)
                self.assertEqual(ctx.exception.status, 503)
            with patch.dict(os.environ, {"GEMINI_API_KEY": "test-key"}):
                with patch("lyfind.gemini_matching.GeminiClientAdapter.describe_photo_bytes", return_value={
                    "category": "earphones", "color": "White", "brand": "Apple",
                    "description": "White wireless earbuds case.", "model": "gemini-4-hydrogen",
                }):
                    out = app.describe_photo(student, payload)
            self.assertEqual(out["category"], "earphones")
            self.assertEqual(out["brand"], "Apple")

    def test_admin_receive_mode_includes_private_details_only_for_staff_or_admin(self):
        import base64
        fake_client = MagicMock()
        fake_client.interactions.create.return_value = types.SimpleNamespace(
            output_text=json.dumps({
                "category": "earphones",
                "color": "Gray",
                "brand": "CMF",
                "description": "Square gray wireless earbuds charging case.",
                "private_details": "Silver round corner dial and subtle dot-matrix CMF emblem.",
            })
        )
        adapter = GeminiClientAdapter(api_key="test-key", client=fake_client)
        admin_out = adapter.describe_photo_bytes(sample_image(), include_private_details=True)
        self.assertIn("dial", admin_out["private_details"])

        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            db = Database(root / "ai_admin.sqlite3")
            db.initialize()
            seed_demo(db, root / "uploads")
            app = Application(db, root, demo_mode=True)
            with db.connect() as conn:
                student = User.from_row(conn.execute("SELECT * FROM users WHERE role='student' LIMIT 1").fetchone())
                admin = User.from_row(conn.execute("SELECT * FROM users WHERE role='admin' LIMIT 1").fetchone())
            payload = {"content": base64.b64encode(sample_image()).decode("ascii"), "mode": "receive"}
            with patch.dict(os.environ, {"GEMINI_API_KEY": "test-key"}):
                with patch("lyfind.gemini_matching.GeminiClientAdapter.describe_photo_bytes", side_effect=lambda raw, include_private_details=False: {"category": "earphones", "color": "Gray", "brand": "CMF", "description": "Square earbuds case.", **({"private_details": "Corner dial."} if include_private_details else {})}):
                    self.assertNotIn("private_details", app.describe_photo(student, payload))
                    self.assertEqual(app.describe_photo(admin, payload)["private_details"], "Corner dial.")
