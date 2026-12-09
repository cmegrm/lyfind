"""Small local HTTP application. All authorization remains in the service layer."""
import base64
import binascii
import hashlib
import hmac
import io
import json
import mimetypes
import os
import secrets
import socket
import sqlite3
import traceback
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from lyfind.users import require_permission
from lyfind.submissions import Submission
from lyfind.auth import AuthService
from lyfind.domain import DomainError
from lyfind.language import decorate
from lyfind.services import Service
from lyfind.storage import resolve_upload
from lyfind.workflows.inventory import default_holding_days
from lyfind.workflows.reports import lost_extra_photo_limit


def instance_id(root):
    return hashlib.sha256(str(Path(root).resolve()).encode()).hexdigest()[:24]


def user_json(user):
    if not user:
        return None
    return {"id": user.id, "name": user.name, "email": user.email, "role": user.role,
            "phone": getattr(user, "phone", ""), "student_number": getattr(user, "student_number", ""),
            "first_name": getattr(user, "first_name", ""), "middle_name": getattr(user, "middle_name", ""),
            "last_name": getattr(user, "last_name", ""), "suffix": getattr(user, "suffix", ""),
            "blocked": user.blocked}


# Logo and icon files that live next to index.html. A fixed list, so no other file in static/ is reachable.
BRAND_FILES = {"/lyfind-logo.svg": "image/svg+xml", "/lyfind-logo-white.svg": "image/svg+xml",
               "/favicon-32.png": "image/png", "/apple-touch-icon.png": "image/png"}


def request_hostname(host_header):
    """Hostname from a Host header, without the port. Supports IPv6 brackets."""
    raw = (host_header or "").strip().lower()
    if not raw:
        return ""
    if raw.startswith("["):
        end = raw.find("]")
        return raw[1:end] if end != -1 else ""
    if raw.count(":") == 1:
        return raw.split(":")[0]
    return raw


def _ipv4_octets(host):
    parts = host.split(".")
    if len(parts) != 4:
        return None
    try:
        nums = [int(part) for part in parts]
    except ValueError:
        return None
    if any(part < 0 or part > 255 for part in nums):
        return None
    return nums


def is_loopback_host(host):
    name = (host or "").lower().strip("[]")
    if name in {"localhost", "127.0.0.1", "::1"}:
        return True
    octets = _ipv4_octets(name)
    return bool(octets and octets[0] == 127)


def is_private_lan_host(host):
    """Classroom Wi-Fi and similar private ranges — not a public internet hostname."""
    name = (host or "").lower().strip("[]").split("%", 1)[0]
    octets = _ipv4_octets(name)
    if octets:
        a, b = octets[0], octets[1]
        if a == 10:
            return True
        if a == 192 and b == 168:
            return True
        if a == 172 and 16 <= b <= 31:
            return True
        if a == 169 and b == 254:
            return True
        if a == 100 and 64 <= b <= 127:
            return True
        return False
    if ":" not in name:
        return False
    if name == "::1" or name.startswith("fe80:"):
        return True
    return name.startswith("fc") or name.startswith("fd")


def _configured_allowed_hosts():
    hosts = []
    for raw_var in ("ALLOWED_HOSTS", "LYFIND_ALLOWED_HOSTS"):
        raw = os.environ.get(raw_var, "")
        for item in raw.split(","):
            cleaned = request_hostname(item)
            if cleaned:
                hosts.append(cleaned)
    for env_key in ("RENDER_EXTERNAL_HOSTNAME", "RAILWAY_PUBLIC_DOMAIN", "PYTHONANYWHERE_DOMAIN"):
        cleaned = request_hostname(os.environ.get(env_key, ""))
        if cleaned:
            hosts.append(cleaned)
    return hosts


def trust_proxy_enabled():
    return os.environ.get("TRUST_PROXY", "0").strip().casefold() in {"1", "true", "yes"}


def client_ip(handler):
    """Return the caller IP, respecting reverse-proxy headers only when TRUST_PROXY=1."""
    direct = handler.client_address[0] if getattr(handler, "client_address", None) else "local"
    if not trust_proxy_enabled():
        return direct
    headers = getattr(handler, "headers", None)
    if headers is None:
        return direct
    forwarded = (headers.get("X-Forwarded-For") or "").strip()
    if forwarded:
        first = forwarded.split(",")[0].strip()
        if first:
            return first[:64]
    real_ip = (headers.get("X-Real-IP") or "").strip()
    if real_ip:
        return real_ip[:64]
    return direct


def host_is_allowed(host_header, bind_host):
    """Block DNS rebinding while allowing localhost, private LAN, or explicitly configured public hosts."""
    name = request_hostname(host_header)
    if not name:
        return False
    for allowed in _configured_allowed_hosts():
        if allowed == "*" or name == allowed or (allowed.startswith(".") and name.endswith(allowed)):
            return True
    bind = (bind_host or "").lower().strip("[]")
    if is_loopback_host(name):
        return True
    if bind in {"0.0.0.0", "::", ""}:
        return is_private_lan_host(name)
    return name == bind or name == bind.split("%", 1)[0]


def lan_ipv4_addresses():
    """Best-effort IPv4 addresses other devices on this Wi-Fi can use."""
    found = []
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as sock:
            sock.connect(("10.0.0.1", 1))
            address = sock.getsockname()[0]
            if is_private_lan_host(address) and address not in found:
                found.append(address)
    except OSError:
        pass
    try:
        for item in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET):
            address = item[4][0]
            if is_private_lan_host(address) and address not in found:
                found.append(address)
    except OSError:
        pass
    return found


def bind_is_all_interfaces(host):
    return (host or "").lower().strip("[]") in {"0.0.0.0", "::", ""}


def probe_host(bind_host):
    """Address to use when checking if our own server is already answering."""
    return "127.0.0.1" if bind_is_all_interfaces(bind_host) else bind_host

class Application:
    def __init__(self, db, root, demo_mode=True):
        self.root = Path(root)
        self.upload_dir = self.root / "data" / "uploads"
        self.upload_dir.mkdir(parents=True, exist_ok=True, mode=0o700)
        self.db, self.demo_mode = db, demo_mode
        self.service = Service(db, upload_dir=self.upload_dir)
        if self.service.prepare_matching():
            with self.service._tx() as conn:
                self.service._run_matching(conn)
        self.auth = AuthService(db, demo_mode=demo_mode)

    def handle(self, handler, method, path, session, user, data):
        if method == "GET":
            if path == "/api/config":
                return {"demo_mode": self.demo_mode, "microsoft_enabled": self.auth.microsoft_enabled,
                        "smtp_enabled": self.auth.smtp_enabled, "school_email_ready": self.auth.can_send_codes,
                        "school_domains": sorted(self.auth.school_domains), "default_holding_days": default_holding_days(),
                        "lost_extra_photo_limit": lost_extra_photo_limit(),
                        "csrf_token": session["csrf"]}
            if path == "/api/session":
                return {"user": user_json(user), "csrf_token": session["csrf"]}
            if path == "/api/dashboard":
                self.require_login(user)
                return decorate(self.service.dashboard(user))
        if method == "POST":
            if path == "/api/auth/demo":
                user = self.auth.demo_login(data.get("role"))
                handler.new_cookie = self.auth.sign_in(session, user)
                return {"user": user_json(user), "csrf_token": session["csrf"]}
            if path == "/api/auth/demo/clear":
                if not self.demo_mode:
                    raise DomainError("Demonstration access is disabled.", 404)
                return self.service.clear_demo_data(user)
            if path == "/api/auth/demo/undo":
                if not self.demo_mode:
                    raise DomainError("Demonstration access is disabled.", 404)
                return self.service.undo_demo_step(user)
            ip = client_ip(handler)
            if path == "/api/auth/school/request":
                return self.auth.request_school_code(data.get("email", ""), ip)
            if path == "/api/auth/school/verify":
                return self.auth.verify_school_code(data.get("email", ""), data.get("code", ""), ip)
            if path == "/api/auth/school/password":
                user = self.auth.set_school_password(
                    data.get("email", ""), data.get("setup_token", ""), data.get("password", ""), data.get("confirm"),
                    ip=ip, first_name=data.get("first_name", ""), middle_name=data.get("middle_name", ""),
                    last_name=data.get("last_name", ""), suffix=data.get("suffix", ""), phone=data.get("phone", ""),
                    account_number=data.get("student_number", ""))
                handler.new_cookie = self.auth.sign_in(session, user)
                return {"user": user_json(user), "csrf_token": session["csrf"]}
            if path == "/api/auth/login":
                user = self.auth.password_login(data.get("email", ""), data.get("password", ""), ip)
                handler.new_cookie = self.auth.sign_in(session, user)
                return {"user": user_json(user), "csrf_token": session["csrf"]}
            if path == "/api/auth/register":
                return self.auth.register(data.get("email", ""), ip, data.get("website", ""))
            if path == "/api/auth/register/resend":
                return self.auth.resend_signup_code(data.get("email", ""), ip)
            if path == "/api/auth/register/verify":
                return self.auth.verify_signup(data.get("email", ""), data.get("code", ""), ip)
            if path == "/api/auth/register/finish":
                user = self.auth.finish_guest(
                    data.get("email", ""), data.get("setup_token", ""), data.get("password", ""), data.get("confirm"),
                    ip, data.get("phone", ""), data.get("first_name", ""), data.get("middle_name", ""),
                    data.get("last_name", ""), data.get("suffix", ""))
                desk_saved = self.service.claim_desk_holds(user)
                handler.new_cookie = self.auth.sign_in(session, user)
                return {"user": user_json(user), "csrf_token": session["csrf"], "desk_saved": desk_saved}
            if path == "/api/auth/staff":
                user = self.auth.staff_login(data.get("email", ""), data.get("password", ""), ip)
                handler.new_cookie = self.auth.sign_in(session, user)
                return {"user": user_json(user), "csrf_token": session["csrf"]}
            if path == "/api/logout":
                self.auth.logout(session)
                handler.new_cookie = ""
                return {"message": "Signed out."}
            self.require_login(user)
            if path == "/api/account/save":
                return {"user": user_json(self.service.update_profile(user, data))}
            if path == "/api/account/password":
                return self.service.change_password(user, data)
            if path == "/api/uploads":
                return self.save_upload(user, data)
            if path == "/api/ai/describe-photo":
                return self.describe_photo(user, data)
            s = self.service
            routes = {
                "/api/feedback": lambda: s.submit_feedback(user, data),
                "/api/reports/lost": lambda: s.create_lost_report(user, data),
                "/api/reports/lost-for-guest": lambda: s.create_lost_report_for_guest(user, data, self.auth, ip),
                "/api/reports/desk-hold": lambda: s.desk_hold_status(user, integer(data, "hold_id")),
                "/api/reports/found": lambda: s.create_found_report(user, data),
                "/api/items/receive": lambda: s.receive_item(user, data),
                "/api/matching/run": lambda: s.run_matching(user),
                "/api/matches/feedback": lambda: s.record_match_feedback(user, integer(data, "match_id"), data.get("judgment"), data.get("revision")),
                "/api/matches/decide": lambda: s.decide_match(user, integer(data, "match_id"), boolean(data, "confirmed")),
                "/api/claims/request-information": lambda: s.claims.request_information(user, integer(data, "claim_id"), data),
                "/api/claims/respond": lambda: s.claims.respond_to_information(user, integer(data, "claim_id"), data),
                "/api/claims/cancel": lambda: s.claims.cancel(user, integer(data, "claim_id")),
                "/api/claims/submit": lambda: s.submit_claim(user, data),
                "/api/claims/online": lambda: s.verify_online(user, integer(data, "claim_id"), boolean(data, "passed"), data.get("reason", "")),
                "/api/claims/consent": lambda: s.record_consent(user, integer(data, "claim_id"), data),
                "/api/claims/in-person": lambda: s.verify_in_person(user, integer(data, "claim_id"), boolean(data, "passed"), data.get("reason", "")),
                "/api/claims/approve": lambda: s.approve_claim(user, integer(data, "claim_id"), data),
                "/api/claims/release": lambda: s.release_item(user, integer(data, "claim_id"), data),
                "/api/items/export": lambda: s.export_inventory(user),
                "/api/items/expire": lambda: s.expire_items(user),
                "/api/staff/save": lambda: s.manage_staff(user, data),
                "/api/reports/review": lambda: s.review_report(user, data),
                "/api/users/block": lambda: s.set_blocked(user, integer(data, "user_id"), boolean(data, "blocked"), data.get("reason", "")),
                "/api/users/password": lambda: s.set_person_password(user, data),
                "/api/users/profile": lambda: s.edit_member_profile(user, data),
                "/api/users/sessions/end": lambda: s.end_member_sessions(user, data),
                "/api/roster/save": lambda: s.roster_save(user, data),
                "/api/roster/import": lambda: s.roster_import(user, data.get("csv", "")),
            }
            if path in routes:
                admin_permission = {
                    "/api/staff/save": "manage_staff",
                    "/api/users/block": "manage_accounts",
                    "/api/users/password": "manage_accounts",
                    "/api/users/profile": "manage_accounts",
                    "/api/users/sessions/end": "manage_accounts",
                    "/api/roster/save": "manage_roster",
                    "/api/roster/import": "manage_roster",
                }.get(path)
                if admin_permission:
                    require_permission(user, admin_permission)
                return routes[path]()
        raise DomainError("This page or action does not exist.", 404)

    @staticmethod
    def require_login(user):
        if user is None:
            raise DomainError("Please sign in to continue.", 401)

    def save_upload(self, user, data):
        kind, claim_id = str(data.get("kind", "")), data.get("claim_id")
        if claim_id is not None:
            claim_id = integer(data, "claim_id")
        self.service.authorize_upload(user, kind, claim_id)
        content = str(data.get("content", ""))
        if len(content) > 7 * 1024 * 1024:
            raise DomainError("That photo is too big. Choose one that is 5 MB or smaller.", 413)
        try:
            raw = base64.b64decode(content, validate=True)
        except (ValueError, binascii.Error):
            raise DomainError("The image could not be read.") from None
        if not raw or len(raw) > 5 * 1024 * 1024:
            raise DomainError("That photo is too big. Choose one that is 5 MB or smaller.")
        mime, ext = inspect_photo(raw, require_decoder=not self.demo_mode)
        name = Path(str(data.get("name", "image"))).name[:180]
        path = self.upload_dir / (secrets.token_hex(24) + ext)
        try:
            with self.db.connect() as conn:
                conn.execute("BEGIN IMMEDIATE")
                submission = Submission(conn, user, "upload", data)
                if submission.result is not None:
                    return submission.result
                if kind in {"claimant_photo", "id_photo", "signature"}:
                    claim = conn.execute("SELECT status,in_person_consent FROM claims WHERE id=?", (claim_id,)).fetchone()
                    if not claim or claim["status"] not in {"step2_pending", "verified"} or not claim["in_person_consent"]:
                        raise DomainError("This claim is no longer ready for evidence capture.")
                with open(path, "xb", opener=lambda name, flags: os.open(name, flags, 0o600)) as photo:
                    photo.write(raw)
                cur = conn.execute("INSERT INTO uploads(owner_id,kind,path,mime,original_name,claim_id) VALUES(?,?,?,?,?,?)",
                                   (user.id, kind, path.name, mime, name, claim_id))
                file_id = cur.lastrowid
                return submission.save({"id": file_id, "url": f"/api/files/{file_id}"}, "id", "url")
        except Exception:
            path.unlink(missing_ok=True)
            raise

    def describe_photo(self, user, data):
        """Read one uploaded item photo with Gemini and return suggested form fields."""
        if not user or user.blocked or not user.active:
            raise DomainError("Please sign in to use AI photo fill.", 403)
        content = str(data.get("content", ""))
        if len(content) > 7 * 1024 * 1024:
            raise DomainError("That photo is too big. Choose one that is 5 MB or smaller.", 413)
        try:
            raw = base64.b64decode(content, validate=True)
        except (ValueError, binascii.Error):
            raise DomainError("The image could not be read.") from None
        if not raw or len(raw) > 5 * 1024 * 1024:
            raise DomainError("That photo is too big. Choose one that is 5 MB or smaller.")
        inspect_photo(raw, require_decoder=not self.demo_mode)
        if not os.environ.get("GEMINI_API_KEY", "").strip():
            raise DomainError("AI photo fill is currently offline. Please enter the item details manually.", 503)
        from lyfind.gemini_matching import GeminiClientAdapter
        include_private = str(data.get("mode", "")).strip().lower() == "receive" and user.role in {"staff", "admin"}
        try:
            return GeminiClientAdapter().describe_photo_bytes(raw, include_private_details=include_private)
        except Exception as error:
            raise DomainError("AI could not read that photo right now. You can still type the details manually.", 503) from error


# JPEG magic also covers iPhone Live Photo stills (MPO). HEIC is refused with a clearer message.
_PHOTO_KINDS = {
    "PNG": ("image/png", ".png", {"PNG"}),
    "JPEG": ("image/jpeg", ".jpg", {"JPEG", "MPO"}),
    "WEBP": ("image/webp", ".webp", {"WEBP"}),
}
_HEIF_BRANDS = {b"heic", b"heif", b"heix", b"mif1", b"msf1"}


def sniff_photo_kind(raw):
    if raw.startswith(b"\x89PNG\r\n\x1a\n"):
        return "PNG"
    if raw.startswith(b"\xff\xd8\xff"):
        return "JPEG"
    if len(raw) >= 12 and raw.startswith(b"RIFF") and raw[8:12] == b"WEBP":
        return "WEBP"
    if len(raw) >= 12 and raw[4:8] == b"ftyp" and raw[8:12].rstrip(b" ").lower() in _HEIF_BRANDS:
        raise DomainError("iPhone HEIC photos are not accepted. Save or export the photo as JPEG, PNG, or WebP.")
    raise DomainError("Use a JPEG, PNG, or WebP photo. Other file types are not accepted.")


def inspect_photo(raw, *, require_decoder=False):
    kind = sniff_photo_kind(raw)
    mime, ext, formats = _PHOTO_KINDS[kind]
    try:
        from PIL import Image
    except ImportError:
        if require_decoder:
            raise DomainError("Photo checking is temporarily unavailable. Contact CSA.", 503) from None
        return mime, ext
    try:
        with Image.open(io.BytesIO(raw)) as image:
            if image.format not in formats:
                raise DomainError("This image is damaged or unsupported.")
            width, height = image.size
            if not width or not height:
                raise DomainError("This image is damaged or unsupported.")
            if width * height > 25_000_000:
                raise DomainError("Choose an image under 25 megapixels.")
            # Decode pixels instead of verify(): iPhone JPEG/MPO stills pass load()
            # even when EXIF, progressive, or a second Live Photo frame is present.
            image.load()
    except DomainError:
        raise
    except Exception:
        raise DomainError("This image is damaged or unsupported.") from None
    return mime, ext


def integer(data, name):
    value = data.get(name)
    if isinstance(value, bool) or not isinstance(value, (int, str)) or not str(value).isdigit():
        raise DomainError("Choose a valid record.")
    try:
        result = int(value)
    except (ValueError, TypeError):
        raise DomainError("Choose a valid record.") from None
    if result < 1:
        raise DomainError("Choose a valid record.")
    return result


def boolean(data, name):
    if not isinstance(data.get(name), bool):
        raise DomainError("That answer was not yes or no. Refresh the page and try again.")
    return data[name]


def make_handler(app):
    class Handler(BaseHTTPRequestHandler):
        server_version = "CSA/1.0"

        def log_message(self, fmt, *args):
            # Avoid printing OAuth authorization codes or uploaded identity details.
            if self.path.startswith("/auth/"):
                return
            super().log_message(fmt, *args)

        def headers_common(self, content_type, cache=False):
            self.send_header("Content-Type", content_type)
            self.send_header("Cache-Control", "public, max-age=3600" if cache else "no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header("Referrer-Policy", "same-origin")
            self.send_header("X-Frame-Options", "DENY")
            self.send_header("Permissions-Policy", "camera=(self), microphone=(), geolocation=(), payment=()")
            self.send_header("Cross-Origin-Opener-Policy", "same-origin")
            self.send_header("Content-Security-Policy", "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
            if self.new_cookie is not None:
                via_https = trust_proxy_enabled() and (self.headers.get("X-Forwarded-Proto", "").strip().lower() == "https")
                secure = "; Secure" if (os.environ.get("COOKIE_SECURE", "0") == "1" or via_https) else ""
                self.send_header("Set-Cookie", f"csa_session={self.new_cookie}; Path=/; HttpOnly; SameSite=Lax; Max-Age={28800 if self.new_cookie else 0}{secure}")

        def json_response(self, status, data=None, error=None, fields=None):
            body = {"ok": error is None, **({"data": data} if error is None else {"error": error})}
            if fields:
                body["fields"] = fields
            raw = json.dumps(body, default=str).encode()
            self.send_response(status)
            self.headers_common("application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(raw)))
            self.end_headers()
            self.wfile.write(raw)

        def redirect(self, location):
            self.send_response(303)
            self.headers_common("text/plain; charset=utf-8")
            self.send_header("Location", location)
            self.send_header("Content-Length", "0")
            self.end_headers()

        def handle_one_request(self):
            try:
                super().handle_one_request()
            except (BrokenPipeError, ConnectionResetError):
                self.close_connection = True

        def do_GET(self):
            self.dispatch("GET")

        def do_POST(self):
            self.dispatch("POST")

        def dispatch(self, method):
            self.new_cookie = None
            try:
                # Public names require an explicit deployment allowlist.
                if not host_is_allowed(self.headers.get("Host", ""), self.server.server_address[0]):
                    raise DomainError("This host is not allowed.", 403)
                if method == 'GET' and urlparse(self.path).path == '/api/health':
                    return self.json_response(200, {'application':'lyfind','instance':instance_id(app.root),'pid':os.getpid(), 'database':getattr(app.db, 'backend', 'sqlite')})
                cookies = SimpleCookie()
                try:
                    cookies.load(self.headers.get("Cookie", ""))
                except Exception:
                    cookies = SimpleCookie()
                token = cookies.get("csa_session")
                session, self.new_cookie = app.auth.session(token.value if token else "")
                user = app.auth.current_user(session)
                parsed = urlparse(self.path)
                path, data = parsed.path, {}
                if method == "POST":
                    origin = self.headers.get("Origin")
                    if origin and urlparse(origin).netloc != self.headers.get("Host"):
                        raise DomainError("This request came from another site.", 403)
                    csrf = self.headers.get("X-CSRF-Token", "")
                    if csrf and user is None and path.startswith("/api/") and not path.startswith("/api/auth/"):
                        app.require_login(user)
                    if not csrf.isascii() or not hmac.compare_digest(csrf, session["csrf"]):
                        raise DomainError("Refresh the page and try again.", 403)
                    try:
                        length = int(self.headers.get("Content-Length", "0"))
                    except ValueError:
                        raise DomainError("The submitted data has an invalid length.") from None
                    if length < 0 or length > 9 * 1024 * 1024:
                        raise DomainError("This request is too large.", 413)
                    raw = self.rfile.read(length)
                    if len(raw) != length:
                        raise DomainError("The submitted data was incomplete.")
                    try:
                        data = json.loads(raw or b"{}")
                    except (ValueError, RecursionError):
                        raise DomainError("The submitted data is invalid.") from None
                    if not isinstance(data, dict):
                        raise DomainError("The submitted data must be an object.")
                if method == "GET" and path == "/auth/microsoft":
                    return self.redirect(app.auth.microsoft_start(session))
                if method == "GET" and path == "/auth/microsoft/callback":
                    result = app.auth.microsoft_finish(session, {k: v[0] for k, v in parse_qs(parsed.query).items()})
                    self.new_cookie = app.auth.sign_in(session, result)
                    return self.redirect("/")
                if method == "GET" and path.startswith("/inventory/"):
                    parts = path.split("/")
                    if len(parts) not in (3, 4) or (len(parts) == 4 and parts[3] not in ("label", "qr.png")):
                        raise DomainError("This inventory link was not found.", 404)
                    item_id = integer({"item": parts[2]}, "item")
                    if len(parts) == 3 and user is None:
                        return self.redirect(f"/?inventory={item_id}")
                    app.require_login(user)
                    app.service.inventory.inventory_reference(user, item_id)
                    if len(parts) == 3:
                        return self.redirect(f"/?inventory={item_id}")
                    if parts[3] == "label":
                        label = f"""<!doctype html><html lang="en"><meta charset="utf-8">
                        <meta name="viewport" content="width=device-width, initial-scale=1">
                        <title>LyFind inventory label {item_id:06d}</title><link rel="stylesheet" href="/style.css?v=443"><link rel="stylesheet" href="/glass.css?v=443">
                        <main class="inventory-label"><div class="label-card"><p class="label-brand">LyFind · CSA inventory</p><h1>{item_id:06d}</h1>
                        <img src="/inventory/{item_id}/qr.png" alt="Scan to open inventory item {item_id}" width="220" height="220">
                        <p class="label-instruction">Scan to open the inventory record</p><p class="label-security">Authorized CSA account required</p></div>
                        <div class="label-tools"><button class="btn primary" id="print-label" type="button">Print label</button><a class="btn secondary" href="/inventory/{item_id}">Open record</a></div><p class="label-help">Print at actual size. Keep the QR code clear and unobstructed.</p></main><script src="/label.js"></script></html>"""
                        return self.content_response(label.encode(), "text/html; charset=utf-8")
                    try:
                        import segno
                    except ImportError as error:
                        raise DomainError("QR labels require the configured QR package.", 503) from error
                    scheme = "https" if os.getenv("COOKIE_SECURE") == "1" else "http"
                    origin = os.getenv("LYFIND_QR_ORIGIN") or f"{scheme}://{self.headers['Host']}"
                    url = urlparse(origin)
                    if (url.scheme not in {"http", "https"} or not url.hostname or url.username is not None
                            or url.path not in {"", "/"} or url.params or url.query or url.fragment):
                        raise DomainError("The QR origin is misconfigured. Contact CSA.", 503)
                    buffer = io.BytesIO()
                    segno.make_qr(origin.rstrip("/") + f"/inventory/{item_id}", error="m").save(buffer, kind="png", scale=7)
                    return self.content_response(buffer.getvalue(), "image/png")
                if method == "GET" and path.startswith("/api/files/"):
                    app.require_login(user)
                    file_id = integer({"id": path.rsplit("/", 1)[-1]}, "id")
                    row = app.service.file_access(user, file_id)
                    target = resolve_upload(app.upload_dir, row["path"], must_exist=True)
                    return self.file_response(target, row["mime"])
                if path.startswith("/api/"):
                    return self.json_response(200, app.handle(self, method, path, session, user, data))
                if method == "GET" and path.startswith("/assets/"):
                    name = Path(path).name
                    kinds = {".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml"}
                    kind = kinds.get(Path(name).suffix.lower())
                    if not kind:
                        raise DomainError("This page does not exist.", 404)
                    return self.file_response(app.root / "static" / "assets" / name, kind, cache=True)
                if method == "GET" and path in BRAND_FILES:
                    return self.file_response(app.root / "static" / path[1:], BRAND_FILES[path], cache=True)
                if method == "GET" and path in ("/", "/index.html", "/app.js", "/theme.js", "/style.css", "/glass.css", "/label.js"):
                    target = app.root / "static" / ("index.html" if path == "/" else path[1:])
                    return self.file_response(target, mimetypes.guess_type(str(target))[0] or "text/plain")
                raise DomainError("This page does not exist.", 404)
            except DomainError as exc:
                address = urlparse(self.path).path
                if method == "GET" and not address.startswith(("/api/", "/assets/")) and getattr(exc, "status", 400) in (404, 503) \
                        and "text/html" in self.headers.get("Accept", ""):
                    # A person who typed a wrong address or opened an unavailable sign-in lands on the app, not on raw JSON.
                    return self.redirect("/")
                self.json_response(getattr(exc, "status", 400), error=str(exc), fields=getattr(exc, "fields", None))
            except (ValueError, TypeError, KeyError):
                self.json_response(400, error="Please check the submitted fields.")
            except (BrokenPipeError, ConnectionResetError):
                raise
            except Exception as exc:
                # Python versions vary in whether sqlite exceptions expose an error code.
                if isinstance(exc, sqlite3.OperationalError) and str(exc) in {
                    "database is locked", "database table is locked"
                }:
                    return self.json_response(503, error="LyFind is busy. Wait a moment and try again.")
                traceback.print_exc()
                self.json_response(500, error="LyFind could not complete this request. If it keeps happening, contact CSA.")

        def file_response(self, target, mime, cache=False):
            if not target.is_file():
                raise DomainError("This file is unavailable.", 404)
            return self.content_response(target.read_bytes(), mime, cache)

        def content_response(self, raw, mime, cache=False):
            self.send_response(200)
            self.headers_common(mime, cache=cache)
            self.send_header("Content-Length", str(len(raw)))
            self.end_headers()
            self.wfile.write(raw)
    return Handler


def serve(app, host="127.0.0.1", port=8765, open_browser=False):
    server = ThreadingHTTPServer((host, port), make_handler(app))
    print("LyFind is ready. Open it in a browser — this is a local website, not an App Store app.", flush=True)
    print(f"This computer:  http://127.0.0.1:{port}", flush=True)
    if bind_is_all_interfaces(host):
        lan = lan_ipv4_addresses()
        if lan:
            for address in lan:
                print(f"Other devices on the same Wi-Fi:  http://{address}:{port}", flush=True)
        else:
            print("Other devices: could not detect a LAN IP. On this computer run ipconfig (Windows) or ifconfig (Mac) and open http://THAT-IP:%s" % port, flush=True)
        print("Phones, Windows, and other PCs share this computer's database. Do not start a second copy unless you want separate data.", flush=True)
        print("macOS may ask to allow incoming connections. Windows Defender Firewall may block Python until you allow it.", flush=True)
        print("This-computer-only: python3 main.py --host 127.0.0.1", flush=True)
    elif is_loopback_host(host):
        print("Other devices cannot connect (listening on this computer only). For the same Wi-Fi, start with: python3 main.py --lan", flush=True)
    else:
        print(f"Network address:  http://{host}:{port}", flush=True)
    print("Demonstration mode (sample accounts enabled). Sign-in codes are emailed, not shown on screen." if app.demo_mode else "Live mode", flush=True)
    if open_browser:
        import threading
        import webbrowser
        threading.Thread(target=webbrowser.open, args=(f"http://127.0.0.1:{port}/",), daemon=True).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
