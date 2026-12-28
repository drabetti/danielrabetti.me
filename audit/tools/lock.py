"""Lock the app "Auditing Prediction Markets" with a password, so that only an encrypted copy goes online.

The app lives as three plain files in a folder outside the site (index.html, market_makers.js and
skilled_wallets.js). This script joins them into one page (the two lists
written into the page), compresses it with gzip and seals it as audit/app.enc.json. The page audit/index.html
asks for the password, opens the copy in the reader's browser (audit/lock.js) and shows the app.

usage: python lock.py lock  SOURCE_FOLDER   after every change of the app or of its lists
       python lock.py check SOURCE_FOLDER   does the password open the copy, and does it match the source?

The password is asked for, or read from the environment variable AUDIT_PASSWORD. It is never written to a
file. To change it, run "lock" with the new one. After "lock", raise DATA_VERSION in audit/lock.js.
Needs the package "cryptography".

The key comes from the password by PBKDF2-SHA256 and the page is sealed with AES-256-GCM, as in the DeFi
Library (library/tools/8_lock.py). ITERATIONS is written into the copy.
"""
import base64
import getpass
import gzip
import json
import os
import sys

from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC

ITERATIONS = 600_000
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))      # the audit folder of the site
SEALED = os.path.join(HERE, "app.enc.json")
LISTS = ["market_makers.js", "skilled_wallets.js"]


def bundle(src):
    """The app as one page: each <script src="list.js"></script> replaced by the list itself."""
    with open(os.path.join(src, "index.html"), encoding="utf-8") as fh:
        page = fh.read()
    for name in LISTS:
        tag = '<script src="%s"></script>' % name
        if page.count(tag) != 1:
            raise SystemExit("index.html should load %s exactly once" % name)
        with open(os.path.join(src, name), encoding="utf-8") as fh:
            js = fh.read()
        if "</script" in js.lower():
            raise SystemExit(name + " contains </script>")
        page = page.replace(tag, "<script>\n" + js.rstrip() + "\n</script>")
    return page.encode("utf-8")


def key_of(password, salt, iterations):
    return PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=salt, iterations=iterations).derive(password.encode("utf-8"))


def b64(b):
    return base64.b64encode(b).decode("ascii")


def main():
    what = sys.argv[1] if len(sys.argv) == 3 else ""
    if what not in ("lock", "check"):
        raise SystemExit(__doc__)
    src = sys.argv[2]
    password = (os.environ.get("AUDIT_PASSWORD") or getpass.getpass("Audit password: ")).strip()
    if not password:
        raise SystemExit("no password given")
    page = bundle(src)

    if what == "lock":
        salt, iv = os.urandom(16), os.urandom(12)
        key = key_of(password, salt, ITERATIONS)
        data = AESGCM(key).encrypt(iv, gzip.compress(page, mtime=0), None)
        doc = {"iterations": ITERATIONS, "salt": b64(salt), "iv": b64(iv), "gzip": True, "data": b64(data)}
        with open(SEALED, "w", encoding="utf-8", newline="\n") as fh:
            fh.write(json.dumps(doc) + "\n")
        print("locked", len(page), "bytes of page into", os.path.relpath(SEALED, os.path.dirname(HERE)), os.path.getsize(SEALED), "bytes")
        print("now raise DATA_VERSION in audit/lock.js")
        return

    with open(SEALED, encoding="utf-8") as fh:
        d = json.load(fh)
    key = key_of(password, base64.b64decode(d["salt"]), d["iterations"])
    try:
        out = AESGCM(key).decrypt(base64.b64decode(d["iv"]), base64.b64decode(d["data"]), None)
    except InvalidTag:
        raise SystemExit("the password does not open app.enc.json")
    if d.get("gzip"):
        out = gzip.decompress(out)
    print("opens with the password;", "MATCHES the source" if out == page else "DIFFERS from the source (run lock again)")


if __name__ == "__main__":
    main()
