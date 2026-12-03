"""Read-only integration readiness checks; credentials are never printed."""
import importlib.util
import os


def check_configuration():
    groups = {
        "University Microsoft sign-in": ("MICROSOFT_TENANT_ID", "MICROSOFT_CLIENT_ID", "MICROSOFT_CLIENT_SECRET", "UNIVERSITY_EMAIL_DOMAINS"),
        "Guest email delivery": ("SMTP_HOST", "SMTP_FROM"),
    }
    result = {}
    for label, names in groups.items():
        missing = [name for name in names if not os.environ.get(name, "").strip()]
        result[label] = {"configured": not missing, "missing": missing}
    sdk = importlib.util.find_spec("msal") is not None
    result["University Microsoft sign-in"]["sdk_installed"] = sdk
    result["University Microsoft sign-in"]["configured"] &= sdk
    return result
