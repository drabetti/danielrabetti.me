"""Build library/working.js (the working papers) from the reviewed candidates.

Reads <work>/candidates_wp.json (step 6) and curation_wp.json (next to this script: the hand review).
A working paper whose title is also in papers.js gets a pointer to the published version.

usage: python 7_build_working.py <work_dir> <papers.js> <out working.js> [--print]
"""
import datetime
import json
import os
import re
import sys
import unicodedata

from terms import RULES, TOPICS

WORK, PUBLISHED, OUT = sys.argv[1:4]
SHOW = "--print" in sys.argv
SOURCES = [("NBER", "NBER Working Paper Series"), ("SSRN", "SSRN")]
SSRN_MIN_CITES = 25      # keep these three in step with 5_search_working.py
SSRN_RECENT_FROM = "2025-01-01"
SSRN_RECENT_MIN_CITES = 5


def key_of(title):
    t = unicodedata.normalize("NFKD", title).encode("ascii", "ignore").decode("ascii").lower()
    return re.sub(r"[^a-z0-9]+", " ", t).strip()


def surnames(names):
    return {key_of(n).split()[-1] for n in names if key_of(n)}


def tidy_title(t):
    t = re.sub(r"\s+", " ", t).strip().replace("‐", "-").replace("‑", "-")
    t = re.sub(r"\s*\*+$", "", t)
    return re.sub(r"''", '"', t.replace("``", '"'))


with open(os.path.join(WORK, "candidates_wp.json"), encoding="utf-8") as fh:
    cands = json.load(fh)
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "curation_wp.json"), encoding="utf-8") as fh:
    cur = json.load(fh)
include, exclude = set(cur["include"]), set(cur["exclude"])
ALIAS = cur.get("authors", {})

with open(PUBLISHED, encoding="utf-8") as fh:
    s = fh.read()
published = {key_of(p["t"]): p for p in json.loads(s[s.index("{"):s.rindex("}") + 1])["papers"]}

papers, unreviewed = [], []
for c in cands:
    doi = c["src"].get("NBER") or c["src"]["SSRN"]
    ids = {doi} | set(c["src"].values()) | set(c.get("alt", []))      # the review may name any record of the paper
    if doi in exclude or not ids & include:
        if not ids & (include | exclude):
            unreviewed.append(doi + " | " + c["title"])
        continue
    title = tidy_title(c["title"])
    topics = cur.get("topics", {}).get(doi)
    if topics is None:
        # the title alone decides: a rule that meets a stray word in a long abstract files the paper
        # under the wrong topic, and most SSRN records carry no abstract anyway
        topics = [k for k, rx in RULES if rx.search(title.lower())]
        order = [k for k, _ in TOPICS]
        topics = sorted(set(topics), key=order.index)
        if "markets" in topics and len(topics) > 3:
            topics.remove("markets")
        if not topics:
            # no rule fits: a paper about the technology in general goes under the blockchain topic,
            # one about digital money under money, anything else under markets
            low = title.lower()
            if re.search(r"blockchain|block chain|distributed ledger|decentrali[sz]ed|web ?3|consensus", low):
                topics = ["chain"]
            elif re.search(r"token|coin offering", low):
                topics = ["tokens"]
            elif re.search(r"crypto|bitcoin", low):
                topics = ["markets"]
            elif re.search(r"money|monies|monetar|currenc|payment|libra|dollar", low):
                topics = ["money"]
            else:
                topics = ["markets"]
        topics = topics[:4]
    names = [ALIAS.get(n, n).replace("\u2010", "-").replace("\u2011", "-") for n in c["a"]]
    p = {"t": title, "a": names, "y": c["y"], "d": c.get("d") or str(c["y"]),
         "s": [code for code, _ in SOURCES if code in c["src"]], "l": {code: c["src"][code] for code, _ in SOURCES if code in c["src"]},
         "c": c["c"], "k": topics}
    pub = published.get(c["key"])
    if pub and surnames(pub["a"]) & surnames(names):      # the same title by other authors is another paper
        p["pub"] = {"j": pub["j"], "y": pub["y"], "doi": pub["doi"]}
        if doi not in cur.get("topics", {}):
            p["k"] = pub["k"]          # the published version's topics were set by hand
    papers.append(p)

# papers added by hand: on SSRN or NBER but missing from OpenAlex (curation_wp.json, "manual")
have = {doi for p in papers for doi in p["l"].values()}
for m in cur.get("manual", []):
    if m["doi"] in have:
        continue
    code = "NBER" if m["doi"].startswith("10.3386/") else "SSRN"
    title = tidy_title(m["title"])
    topics = cur.get("topics", {}).get(m["doi"]) or sorted({k for k, rx in RULES if rx.search(title.lower())}, key=[k for k, _ in TOPICS].index)[:4] or ["chain"]
    p = {"t": title, "a": [ALIAS.get(n, n) for n in m["authors"]], "y": int(m["date"][:4]), "d": m["date"], "s": [code], "l": {code: m["doi"]}, "c": 0, "k": topics}
    pub = published.get(key_of(title))
    if pub and surnames(pub["a"]) & surnames(p["a"]):
        p["pub"] = {"j": pub["j"], "y": pub["y"], "doi": pub["doi"]}
    papers.append(p)
    print("added by hand:", m["doi"], title[:60], topics)

papers.sort(key=lambda p: (p["d"], p["t"]), reverse=True)
doc = {
    "updated": datetime.date.today().isoformat(),
    "minCites": SSRN_MIN_CITES,
    "recentFrom": SSRN_RECENT_FROM,
    "recentMinCites": SSRN_RECENT_MIN_CITES,
    "sources": [{"code": c, "name": n} for c, n in SOURCES],
    "topics": [{"id": k, "name": n} for k, n in TOPICS if any(k in p["k"] for p in papers)],
    "papers": papers,
}
head = ("/* ==========================================================================\n"
        "   DeFi Library: the working papers (NBER and SSRN). This file is written by the\n"
        "   library's build script from OpenAlex records; edit the review file, not this one.\n"
        "   t title, a authors, y year, d date, s sources, l the DOI at each source,\n"
        "   c citations (OpenAlex), k topics, pub the published version when it is in papers.js\n"
        "   ========================================================================== */\n")
with open(OUT, "w", encoding="utf-8", newline="\n") as fh:
    fh.write(head + "window.LIBRARY_WP = {\n")
    fh.write('  "updated": %s,\n' % json.dumps(doc["updated"]))
    fh.write('  "minCites": %d,\n' % doc["minCites"])
    fh.write('  "recentFrom": %s,\n' % json.dumps(doc["recentFrom"]))
    fh.write('  "recentMinCites": %d,\n' % doc["recentMinCites"])
    fh.write('  "sources": %s,\n' % json.dumps(doc["sources"], ensure_ascii=False))
    fh.write('  "topics": %s,\n' % json.dumps(doc["topics"], ensure_ascii=False))
    fh.write('  "papers": [\n')
    fh.write(",\n".join("    " + json.dumps(p, ensure_ascii=False) for p in papers))
    fh.write("\n  ]\n};\n")

print("working papers:", len(papers), "| NBER", sum(1 for p in papers if "NBER" in p["s"]), "| SSRN", sum(1 for p in papers if "SSRN" in p["s"]),
      "| on both", sum(1 for p in papers if len(p["s"]) > 1), "| with a published version in the library:", sum(1 for p in papers if p.get("pub")))
print("no authors:", [p["t"][:50] for p in papers if not p["a"]])
by = {}
for p in papers:
    for k in p["k"]:
        by[k] = by.get(k, 0) + 1
print("by topic:", by)
print("not reviewed yet (left out):", len(unreviewed))
for u in unreviewed:
    print("   ", u[:150])
print("written", OUT, os.path.getsize(OUT), "bytes")
if SHOW:
    for p in papers:
        print("%s %-9s c%-5s %-30s | %s | %s" % (p["y"], "+".join(p["s"]), p["c"], ",".join(p["k"]), "; ".join(p["a"])[:40], p["t"][:80]))
