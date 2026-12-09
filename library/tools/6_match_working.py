"""Turn the OpenAlex answers of step 5 into working-paper candidates and print them for review.

A paper that is on NBER and on SSRN under the same title becomes one candidate with both sources.
Writes <work_dir>/candidates_wp.json.
usage: python 6_match_working.py <wp_dir> <work_dir> [NBER|SSRN]
"""
import html
import json
import os
import re
import sys
import unicodedata

from terms import RX_STRONG, RX_WEAK

WP_DIR, WORK = sys.argv[1], sys.argv[2]
ONLY = sys.argv[3] if len(sys.argv) > 3 else ""


def clean(s):
    s = re.sub(r"<[^>]+>", " ", s or "")
    return re.sub(r"\s+", " ", html.unescape(s)).strip()


def key_of(title):
    t = unicodedata.normalize("NFKD", title).encode("ascii", "ignore").decode("ascii").lower()
    return re.sub(r"[^a-z0-9]+", " ", t).strip()


def abstract_of(w):
    inv = w.get("abstract_inverted_index") or {}
    words = sorted((p, word) for word, pos in inv.items() for p in pos)
    return " ".join(word for _, word in words)


cands = {}
for code in ("NBER", "SSRN"):
    path = os.path.join(WP_DIR, code + ".json")
    if not os.path.exists(path):
        continue
    with open(path, encoding="utf-8") as fh:
        for w in json.load(fh)["results"]:
            doi = (w.get("doi") or "").replace("https://doi.org/", "").lower()
            title = clean(w.get("title"))
            if not doi or not title:
                continue
            ab = abstract_of(w)
            k = key_of(title)
            c = cands.get(k)
            if c is None:
                c = cands[k] = {"key": k, "title": title, "y": w.get("publication_year"), "d": w.get("publication_date") or "",
                                "src": {}, "c": 0, "a": [], "t": [], "ab": [], "w": [], "abs": ""}
            c["src"][code] = doi
            c["c"] = max(c["c"], w.get("cited_by_count") or 0)
            if w.get("publication_year") and (not c["y"] or w["publication_year"] < c["y"]):
                c["y"], c["d"] = w["publication_year"], w.get("publication_date") or ""
            names = [a["author"]["display_name"] for a in (w.get("authorships") or []) if (a.get("author") or {}).get("display_name")]
            if len(names) > len(c["a"]):
                c["a"] = names
            c["t"] = sorted(set(c["t"]) | {m.group(0).lower() for m in RX_STRONG.finditer(title)})
            c["ab"] = sorted(set(c["ab"]) | {m.group(0).lower() for m in RX_STRONG.finditer(ab)})
            c["w"] = sorted(set(c["w"]) | {m.group(0).lower() for m in RX_WEAK.finditer(title)})
            if len(ab) > len(c["abs"]):
                c["abs"] = ab

rows = sorted(cands.values(), key=lambda c: (-(c["y"] or 0), c["title"]))
with open(os.path.join(WORK, "candidates_wp.json"), "w", encoding="utf-8") as fh:
    json.dump(rows, fh, ensure_ascii=False, indent=0)

both = sum(1 for c in rows if len(c["src"]) > 1)
print("working-paper candidates: %d (NBER %d, SSRN %d, on both %d)" % (
    len(rows), sum(1 for c in rows if "NBER" in c["src"]), sum(1 for c in rows if "SSRN" in c["src"]), both))
for c in rows:
    if ONLY and ONLY not in c["src"]:
        continue
    flag = ("T" if c["t"] else "-") + ("A" if c["ab"] else "-") + ("w" if c["w"] else "-")
    src = "+".join(sorted(c["src"]))
    doi = c["src"].get("NBER") or c["src"].get("SSRN")
    why = ",".join(c["t"] or c["ab"] or c["w"])[:30]
    print("%s %s %-9s c%-5d %-30s | %s | %s | %s" % (c["y"], flag, src, c["c"], why, doi, c["title"][:110], "; ".join(c["a"])[:40]))
