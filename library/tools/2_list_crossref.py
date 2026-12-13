"""List every article of the library's journals from Crossref (2000 onwards) into <out_dir>/<CODE>.jsonl.

A journal whose file is already complete is skipped.
usage: python defi_crossref.py <out_dir>
"""
import json
import os
import sys
import time
import urllib.parse
import urllib.request

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)

JOURNALS = [
    ("JAE", "0165-4101"), ("JAR", "0021-8456"), ("RAST", "1380-6653"), ("TAR", "0001-4826"), ("CAR", "0823-9150"),
    ("AOS", "0361-3682"),
    ("JF", "0022-1082"), ("JFE", "0304-405X"), ("RFS", "0893-9454"), ("JFQA", "0022-1090"), ("RF", "1572-3097"),
    ("MS", "0025-1909"), ("JIBS", "0047-2506"),
]
SELECT = "DOI,title,abstract,author,issued,published-print,published-online,volume,issue,page,type,container-title,subtitle"


def get(url):
    for attempt in range(5):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "library-builder/1.0"})
            with urllib.request.urlopen(req, timeout=120) as r:
                return json.loads(r.read())
        except Exception as exc:  # noqa: BLE001
            print("   retry after:", str(exc)[:80])
            time.sleep(5 + attempt * 5)
    raise SystemExit("Crossref did not answer")


for code, issn in JOURNALS:
    path = os.path.join(OUT, code + ".jsonl")
    done = path + ".done"
    if os.path.exists(done):
        print("%-5s already listed" % code)
        continue
    cursor, n, with_abs = "*", 0, 0
    with open(path, "w", encoding="utf-8") as fh:
        while True:
            q = {"filter": "from-pub-date:2000-01-01,type:journal-article", "rows": "1000", "cursor": cursor, "select": SELECT}
            data = get("https://api.crossref.org/journals/%s/works?%s" % (issn, urllib.parse.urlencode(q)))["message"]
            items = data.get("items", [])
            for it in items:
                fh.write(json.dumps(it) + "\n")
                n += 1
                with_abs += 1 if it.get("abstract") else 0
            cursor = data.get("next-cursor")
            if not items or not cursor or len(items) < 1000:
                break
            time.sleep(0.5)
    open(done, "w").close()
    print("%-5s %6d articles since 2000, %5d with an abstract (%d%%)" % (code, n, with_abs, 100 * with_abs / max(n, 1)))
