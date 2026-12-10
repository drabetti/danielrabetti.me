"""Turn the OpenAlex answers of step 5 into working-paper candidates and print them for review.

A paper that is on NBER and on SSRN under the same title becomes one candidate with both sources.
One source can also hold a title more than once. When the records share an author they are one
paper posted again: one record is kept whole (the source's own DOI first, then the most cited)
and the others are remembered in "alt". When they share no author they are different papers, or
a copy that someone else uploaded, and each stays a candidate of its own for the review to judge.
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
OWN_DOI = {"NBER": "10.3386/w", "SSRN": "10.2139/ssrn."}


def clean(s):
    s = re.sub(r"<[^>]+>", " ", s or "")
    return re.sub(r"\s+", " ", html.unescape(s)).strip()


def key_of(title):
    t = unicodedata.normalize("NFKD", title).encode("ascii", "ignore").decode("ascii").lower()
    return re.sub(r"[^a-z0-9]+", " ", t).strip()


def surnames(names):
    return {key_of(n).split()[-1] for n in names if key_of(n)}


def same_people(a, b):
    """Two author lists belong to one paper when they share a surname (or one list is empty)."""
    return not a or not b or bool(surnames(a) & surnames(b))


def abstract_of(w):
    inv = w.get("abstract_inverted_index") or {}
    words = sorted((p, word) for word, pos in inv.items() for p in pos)
    return " ".join(word for _, word in words)


def terms(c, title, ab):
    c["t"] = sorted(set(c["t"]) | {m.group(0).lower() for m in RX_STRONG.finditer(title)})
    c["ab"] = sorted(set(c["ab"]) | {m.group(0).lower() for m in RX_STRONG.finditer(ab)})
    c["w"] = sorted(set(c["w"]) | {m.group(0).lower() for m in RX_WEAK.finditer(title)})
    if len(ab) > len(c["abs"]):
        c["abs"] = ab


cands = []            # every candidate
by_key = {}           # title key -> the candidates with that title
# SSRN comes in two files: papers cited often, and recent papers under a lower citation bar (step 5)
FILES = {"NBER": ["NBER.json"], "SSRN": ["SSRN.json", "SSRN_recent.json"]}
for code in ("NBER", "SSRN"):
    works, seen = [], set()
    for name in FILES[code]:
        path = os.path.join(WP_DIR, name)
        if not os.path.exists(path):
            continue
        with open(path, encoding="utf-8") as fh:
            for w in json.load(fh)["results"]:
                if w.get("doi") not in seen:
                    seen.add(w.get("doi"))
                    works.append(w)
    if not works:
        continue
    groups = {}
    if True:
        for w in works:
            doi = (w.get("doi") or "").replace("https://doi.org/", "").lower()
            title = clean(w.get("title"))
            if not doi or not title:
                continue
            names = [a["author"]["display_name"] for a in (w.get("authorships") or []) if (a.get("author") or {}).get("display_name")]
            groups.setdefault(key_of(title), []).append({
                "doi": doi, "title": title, "y": w.get("publication_year"), "d": w.get("publication_date") or "",
                "c": w.get("cited_by_count") or 0, "a": names, "abs": abstract_of(w)})
    for k, recs in groups.items():
        # the papers this source holds under the title: the source's own DOI first, then the most cited
        recs.sort(key=lambda r: (not r["doi"].startswith(OWN_DOI[code]), -r["c"], r["doi"]))
        here = []
        for r in recs:
            twin = next((p for p in here if same_people(r["a"], p["a"])), None)
            if twin:
                twin["alt"].append(r["doi"])
                terms(twin, r["title"], r["abs"])
                continue
            p = {"doi": r["doi"], "title": r["title"], "y": r["y"], "d": r["d"], "c": r["c"], "a": r["a"],
                 "alt": [], "t": [], "ab": [], "w": [], "abs": ""}
            terms(p, r["title"], r["abs"])
            here.append(p)
        for p in here:
            # the same paper at the other source: same title and a shared author
            c = next((c for c in by_key.get(k, []) if code not in c["src"] and same_people(p["a"], c["a"])), None)
            if c is None:
                c = {"key": k, "title": p["title"], "y": p["y"], "d": p["d"], "src": {}, "alt": [], "c": 0, "a": [],
                     "t": [], "ab": [], "w": [], "abs": ""}
                cands.append(c)
                by_key.setdefault(k, []).append(c)
            c["src"][code] = p["doi"]
            c["alt"] = sorted(set(c["alt"]) | set(p["alt"]))
            c["c"] = max(c["c"], p["c"])
            if p["y"] and (not c["y"] or p["y"] < c["y"]):
                c["y"], c["d"] = p["y"], p["d"]
            if len(p["a"]) > len(c["a"]):
                c["a"] = p["a"]
            c["t"] = sorted(set(c["t"]) | set(p["t"]))
            c["ab"] = sorted(set(c["ab"]) | set(p["ab"]))
            c["w"] = sorted(set(c["w"]) | set(p["w"]))
            if len(p["abs"]) > len(c["abs"]):
                c["abs"] = p["abs"]

rows = sorted(cands, key=lambda c: (-(c["y"] or 0), c["title"], c["src"].get("NBER") or c["src"].get("SSRN")))
with open(os.path.join(WORK, "candidates_wp.json"), "w", encoding="utf-8") as fh:
    json.dump(rows, fh, ensure_ascii=False, indent=0)

both = sum(1 for c in rows if len(c["src"]) > 1)
print("working-paper candidates: %d (NBER %d, SSRN %d, on both %d)" % (
    len(rows), sum(1 for c in rows if "NBER" in c["src"]), sum(1 for c in rows if "SSRN" in c["src"]), both))
shared = [k for k, v in by_key.items() if len(v) > 1]
if shared:
    print("titles carried by more than one paper (judge each one):")
    for k in shared:
        for c in by_key[k]:
            print("    %s | c%d | %s | %s" % (c["src"].get("NBER") or c["src"].get("SSRN"), c["c"], "; ".join(c["a"])[:50], c["title"][:70]))
for c in rows:
    if ONLY and ONLY not in c["src"]:
        continue
    flag = ("T" if c["t"] else "-") + ("A" if c["ab"] else "-") + ("w" if c["w"] else "-")
    src = "+".join(sorted(c["src"]))
    doi = c["src"].get("NBER") or c["src"].get("SSRN")
    why = ",".join(c["t"] or c["ab"] or c["w"])[:30]
    print("%s %s %-9s c%-5d %-30s | %s | %s | %s" % (c["y"], flag, src, c["c"], why, doi, c["title"][:110], "; ".join(c["a"])[:40]))
