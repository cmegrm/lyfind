"""Read compatibility for salted Werkzeug passwords in the original MySQL DB.

Format reference: https://werkzeug.palletsprojects.com/en/stable/utils/#module-werkzeug.security
New passwords continue using the application's own password helper.
"""
import hashlib
import hmac
import re


def check_legacy_password(password, encoded):
    try:
        method, salt, expected = encoded.split('$')
        if not salt or len(salt) > 128 or not re.fullmatch(r'[0-9a-f]+', expected):
            return False
        parameters = method.split(':')
        if parameters[0] == 'scrypt' and len(parameters) == 4:
            n, r, p = map(int, parameters[1:])
            memory = 132 * n * r * p
            if not (1024 <= n <= 262144 and n & (n - 1) == 0 and 1 <= r <= 16 and 1 <= p <= 4 and memory <= 256 * 1024 * 1024 and len(expected) == 128):
                return False
            actual = hashlib.scrypt(password.encode(), salt=salt.encode(), n=n, r=r, p=p, maxmem=memory).hex()
        elif parameters[0] == 'pbkdf2' and len(parameters) == 3:
            algorithm, iterations = parameters[1], int(parameters[2])
            if algorithm not in {'sha256', 'sha512'} or not 1000 <= iterations <= 2000000:
                return False
            actual = hashlib.pbkdf2_hmac(algorithm, password.encode(), salt.encode(), iterations).hex()
        else:
            return False
        return hmac.compare_digest(actual, expected)
    except (ValueError, TypeError, AttributeError, OverflowError):
        return False
