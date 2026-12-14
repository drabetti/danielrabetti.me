"""Encrypt the library's data with the library password, so that only the encrypted copies go online.

The page and the hand review are kept in four plain files that stay on this computer (.gitignore keeps
them out of GitHub). Each has an encrypted copy beside it, and only that copy is published:

    library/papers.js               -> library/papers.enc.json
    library/working.js              -> library/working.enc.json
    library/tools/curation.json     -> library/tools/curation.enc.json
    library/tools/curation_wp.json  -> library/tools/curation_wp.enc.json

usage: python 8_lock.py lock      after every rebuild or change of one of the four files
       python 8_lock.py unlock    write the plain files back from the encrypted copies (a new computer)
       python 8_lock.py check     does the password open the copies, and do they match the plain files?

The password is asked for, or read from the environment variable LIBRARY_PASSWORD. It is never written
to a file. To change it, run "lock" with the new one. Needs the package "cryptography".

The key comes from the password by PBKDF2-SHA256 and the files are sealed with AES-256-GCM, which
library/lock.js opens in the reader's browser. ITERATIONS is written into each copy.
"""
import base64
import getpass
import json
import os
import sys

from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC

ITERATIONS = 600_000
TOOLS = os.path.dirname(os.path.abspath(__file__))
LIB = os.path.dirname(TOOLS)
FILES = [
    (os.path.join(LIB, "papers.js"), os.path.join(LIB, "papers.enc.json")),
    (os.path.join(LIB, "working.js"), os.path.join(LIB, "working.enc.json")),
    (os.path.join(TOOLS, "curation.json"), os.path.join(TOOLS, "curation.enc.json")),
    (os.path.join(TOOLS, "curation_wp.json"), os.path.join(TOOLS, "curation_wp.enc.json")),
]


def key_of(password, salt, iterations):
    return PBKDF2HMAC(algorithm=hashes.SHA256(), length=32, salt=salt, iterations=iterations).derive(password.encode("utf-8"))


def b64(b):
    return base64.b64encode(b).decode("ascii")


def open_copy(path, password):
    with open(path, encoding="utf-8") as fh:
        d = json.load(fh)
    key = key_of(password, base64.b64decode(d["salt"]), d["iterations"])
    return AESGCM(key).decrypt(base64.b64decode(d["iv"]), base64.b64decode(d["data"]), None)


def main():
    what = sys.argv[1] if len(sys.argv) == 2 else ""
    if what not in ("lock", "unlock", "check"):
        raise SystemExit(__doc__)
    password = (os.environ.get("LIBRARY_PASSWORD") or getpass.getpass("Library password: ")).strip()
    if not password:
        raise SystemExit("no password given")

    if what == "lock":
        salt = os.urandom(16)               # one salt per run, so the page derives the key once
        key = key_of(password, salt, ITERATIONS)
        for plain, sealed in FILES:
            with open(plain, "rb") as fh:
                data = fh.read()
            iv = os.urandom(12)
            doc = {"iterations": ITERATIONS, "salt": b64(salt), "iv": b64(iv), "data": b64(AESGCM(key).encrypt(iv, data, None))}
            with open(sealed, "w", encoding="utf-8", newline="\n") as fh:
                fh.write(json.dumps(doc) + "\n")
            print("locked", os.path.relpath(sealed, LIB), os.path.getsize(sealed), "bytes")
        print("now raise DATA_VERSION in library/lock.js")
        return

    for plain, sealed in FILES:
        try:
            data = open_copy(sealed, password)
        except InvalidTag:
            raise SystemExit("wrong password for " + os.path.relpath(sealed, LIB))
        if what == "unlock":
            with open(plain, "wb") as fh:
                fh.write(data)
            print("unlocked", os.path.relpath(plain, LIB), len(data), "bytes")
        else:
            same = os.path.exists(plain) and open(plain, "rb").read() == data
            print("opens   ", os.path.relpath(sealed, LIB), "| same as the plain file" if same else "| DIFFERS from the plain file: run lock")


main()
