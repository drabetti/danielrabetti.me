"""Build library/papers.js from the reviewed candidates.

Reads <work>/candidates.json and curation.json (next to this script: the hand review),
takes each paper's details from the Crossref lists and from OpenAlex (author names, citation counts),
and writes the data file of the library page.

usage: python defi_build.py <crossref_dir> <openalex_dir> <work_dir> <out papers.js> [--print]
"""
import datetime
import glob
import html
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request

CR_DIR, OA_DIR, WORK, OUT = sys.argv[1:5]
SHOW = "--print" in sys.argv
KEY = os.environ.get("OPENALEX_API_KEY", "")

JOURNALS = [
    ("JAE", "Journal of Accounting and Economics", "Accounting"),
    ("JAR", "Journal of Accounting Research", "Accounting"),
    ("RAST", "Review of Accounting Studies", "Accounting"),
    ("TAR", "The Accounting Review", "Accounting"),
    ("CAR", "Contemporary Accounting Research", "Accounting"),
    ("JF", "The Journal of Finance", "Finance"),
    ("JFE", "Journal of Financial Economics", "Finance"),
    ("RFS", "The Review of Financial Studies", "Finance"),
    ("JFQA", "Journal of Financial and Quantitative Analysis", "Finance"),
    ("RF", "Review of Finance", "Finance"),
    ("MS", "Management Science", "Management"),
    ("JIBS", "Journal of International Business Studies", "Management"),
]
TOPICS = [
    ("markets", "Cryptocurrency markets"),
    ("chain", "Blockchain design and mining"),
    ("tokens", "Tokens and ICOs"),
    ("defi", "DeFi protocols"),
    ("money", "Stablecoins and digital money"),
    ("assets", "Tokenized assets and NFTs"),
    ("crime", "Cybercrime and manipulation"),
    ("acct", "Accounting, audit, tax and regulation"),
    ("enterprise", "Enterprise blockchain"),
    ("prediction", "Prediction markets"),
]
RULES = [
    ("prediction", r"prediction markets?|information markets?|iowa electronic|polymarket|kalshi"),
    ("money", r"stable[- ]?coins?|cbdcs?|central bank digital|digital currenc|digital money|tether|payment (?:system|vehicle|competition)|currency competition"),
    ("defi", r"decentrali[sz]ed finance|\bdefi\b|decentrali[sz]ed exchanges?|automated market mak|uniswap|\bdex\b|liquidity (?:pool|provision)|lending protocol|maximal extractable|front-?running|\bdaos?\b|decentrali[sz]ed autonomous|decentrali[sz]ed governance|smart contracts?"),
    ("tokens", r"initial coin offerings?|\bicos?\b|token (?:sale|offering|retention)s?|tokenomics|utility tokens?|token-based|digital tokens?|crypto[- ]?tokens?|platform tokeni|token systems?"),
    ("assets", r"tokeni[sz]ation|tokeni[sz]ed|\bnfts?\b|non-?fungible|fractional (?:equity|ownership)|asset-backed|royalt"),
    ("crime", r"ransomware|darknet|dark web|illegal|illicit|launder|cyber-?crimes?|cybersecurity|fraud|scams?|terroris|manipulat|wash trading|pump-and-dump|hack|attacks?"),
    ("acct", r"\baudit|financial report|\btax|disclosure|accounting|assurance|regulat|\birs\b"),
    ("chain", r"proof[- ]of[- ](?:work|stake)|\bmining\b|\bminers?\b|consensus|permissionless|\bfork|scal(?:e|ing)|lightning network|committee-based|transaction fees?|blockchain (?:design|protocol|governance|security)|folk theorem|layer-2"),
    ("enterprise", r"supply chain|traceab|newsvendor|trade finance|permissioned|supplier|greenhouse|environmental monitoring"),
    ("markets", r"returns?|pricing|trading|arbitrage|exchanges?|volatility|factors?|liquidity|investors?|bubbles?|futures|price discovery|market quality|carry"),
]
RULES = [(k, re.compile(rx, re.I)) for k, rx in RULES]
PARTICLES = {"de", "del", "della", "der", "den", "di", "da", "dos", "du", "la", "le", "van", "von", "ter", "ten", "el", "al", "bin", "y"}


def clean(s):
    s = re.sub(r"<[^>]+>", " ", s or "")
    return re.sub(r"\s+", " ", html.unescape(s)).strip()


def name_case(s):
    """Wiley prints Journal of Finance authors in capitals: bring them back to ordinary case."""
    if s != s.upper():
        return s
    out = []
    for w in s.split():
        low = w.lower()
        if low in PARTICLES:
            out.append(low)
            continue
        w2 = "-".join(p[:1].upper() + p[1:].lower() for p in w.split("-"))
        w2 = re.sub(r"\bMc([a-z])", lambda m: "Mc" + m.group(1).upper(), w2)
        w2 = re.sub(r"\bO'([a-z])", lambda m: "O'" + m.group(1).upper(), w2)
        w2 = re.sub(r"\bD'([a-z])", lambda m: "D'" + m.group(1).upper(), w2)
        out.append(w2)
    return " ".join(out)


def tidy_author(n):
    n = name_case(n)
    n = re.sub(r"(?<![A-Za-z.'-])([A-Z])(?=\s|$)", r"\1.", n)      # an initial printed without its full stop
    return ALIAS.get(n, n)


def dp(it, key):
    parts = ((it.get(key) or {}).get("date-parts") or [[None]])[0]
    return parts if parts and parts[0] else None


with open(os.path.join(WORK, "candidates.json"), encoding="utf-8") as fh:
    cands = {c["doi"]: c for c in json.load(fh)}
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "curation.json"), encoding="utf-8") as fh:
    cur = json.load(fh)
exclude = {d.lower() for d in cur.get("exclude", [])}
include = [d.lower() for d in cur.get("include", [])]
ALIAS = cur.get("authors", {})
keep = [d for d in cands if d not in exclude]

# Crossref records of the kept papers (and of the papers added by hand)
cross, cross_code = {}, {}
want = set(keep) | set(include)
for path in glob.glob(os.path.join(CR_DIR, "*.jsonl")):
    code = os.path.basename(path)[:-6]
    with open(path, encoding="utf-8") as fh:
        for line in fh:
            if '"DOI"' not in line:
                continue
            it = json.loads(line)
            d = it["DOI"].lower()
            if d in want:
                cross[d] = it
                cross_code[d] = code
for d in include:
    if d not in cands:
        if d not in cross:
            raise SystemExit("a paper added by hand is not in the journal lists: " + d)
        cands[d] = {"doi": d, "j": cross_code[d], "title": clean((cross[d].get("title") or [""])[0])}
        keep.append(d)

# OpenAlex records: the ones already collected, then the rest in batches of 50
alex = {}
for path in glob.glob(os.path.join(OA_DIR, "*.json")):
    with open(path, encoding="utf-8") as fh:
        for w in json.load(fh)["results"]:
            d = (w.get("doi") or "").replace("https://doi.org/", "").lower()
            if d:
                alex[d] = w
cache = os.path.join(WORK, "openalex_extra.json")
if os.path.exists(cache):
    with open(cache, encoding="utf-8") as fh:
        alex.update(json.load(fh))
missing = [d for d in keep if d not in alex]
if missing:
    extra = {}
    for i in range(0, len(missing), 50):
        batch = missing[i:i + 50]
        q = {"filter": "doi:" + "|".join(batch), "per-page": "50",
             "select": "id,doi,title,publication_year,publication_date,type,authorships,biblio,cited_by_count,abstract_inverted_index"}
        if KEY:
            q["api_key"] = KEY
        req = urllib.request.Request("https://api.openalex.org/works?" + urllib.parse.urlencode(q), headers={"User-Agent": "library-builder/1.0"})
        with urllib.request.urlopen(req, timeout=90) as r:
            left = r.headers.get("X-RateLimit-Remaining")
            for w in json.loads(r.read())["results"]:
                d = (w.get("doi") or "").replace("https://doi.org/", "").lower()
                extra[d] = w
        print("OpenAlex batch of %d read, credits left today: %s" % (len(batch), left))
        time.sleep(1.2)
    alex.update(extra)
    old = {}
    if os.path.exists(cache):
        with open(cache, encoding="utf-8") as fh:
            old = json.load(fh)
    old.update(extra)
    with open(cache, "w", encoding="utf-8") as fh:
        json.dump(old, fh)


def abstract_of(d):
    it, w = cross.get(d), alex.get(d)
    if it and it.get("abstract"):
        return clean(it["abstract"])
    inv = (w or {}).get("abstract_inverted_index")
    if inv:
        words = sorted((p, word) for word, pos in inv.items() for p in pos)
        return " ".join(word for _, word in words)
    return ""


papers = []
for d in keep:
    c, it, w = cands[d], cross.get(d), alex.get(d) or {}
    title = clean((it.get("title") or [""])[0]) if it else c["title"]
    title = re.sub(r"\*+$", "", title).strip().replace("‐", "-").replace("‑", "-")
    if it and it.get("subtitle") and clean(it["subtitle"][0]) and clean(it["subtitle"][0]).lower() not in title.lower():
        title = title.rstrip(":") + ": " + clean(it["subtitle"][0])
    authors = [a["author"]["display_name"] for a in (w.get("authorships") or []) if a.get("author", {}).get("display_name")]
    if it and it.get("author"):
        cr_authors = [tidy_author(clean(" ".join(x for x in (a.get("given"), a.get("family")) if x))) for a in it["author"] if a.get("family")]
        # Crossref has the names as printed; OpenAlex is used only when Crossref lists nobody
        if cr_authors:
            authors = cr_authors
    b = w.get("biblio") or {}
    vol = (it or {}).get("volume") or b.get("volume") or ""
    issue = (it or {}).get("issue") or b.get("issue") or ""
    pages = (it or {}).get("page") or ""
    if not pages and b.get("first_page"):
        pages = b["first_page"] + ("-" + b["last_page"] if b.get("last_page") and b["last_page"] != b["first_page"] else "")
    pages = pages.replace("-", "–")
    pr = dp(it, "published-print") if it else None
    on = (dp(it, "published-online") or dp(it, "issued")) if it else None
    first = pr if (pr and vol) else (on or pr)
    year = (first or [w.get("publication_year")])[0]
    date = "-".join("%02d" % x if i else "%04d" % x for i, x in enumerate(first)) if first else (w.get("publication_date") or str(year))
    text = (title + " " + abstract_of(d)).lower()
    topics = cur.get("topics", {}).get(d)
    if topics is None:
        topics = [k for k, rx in RULES if rx.search(text)]
        if c["j"] in ("JAE", "JAR", "RAST", "TAR", "CAR") and "acct" not in topics:
            topics.append("acct")
        order = [k for k, _ in TOPICS]
        topics = sorted(set(topics), key=order.index)
        # "markets" is the catch-all: keep it only when little else describes the paper
        if "markets" in topics and len(topics) > 3:
            topics.remove("markets")
        topics = topics[:4] or ["markets"]
    papers.append({"t": title, "a": authors, "j": c["j"], "y": year, "d": date, "v": vol, "i": issue, "p": pages,
                   "doi": d, "c": w.get("cited_by_count") or 0, "k": topics})

papers.sort(key=lambda p: (p["d"], p["t"]), reverse=True)
doc = {
    "updated": datetime.date.today().isoformat(),
    "journals": [{"code": c, "name": n, "field": f} for c, n, f in JOURNALS],
    # a topic with no paper is left out, so the page shows no empty filter
    "topics": [{"id": k, "name": n} for k, n in TOPICS if any(k in p["k"] for p in papers)],
    "papers": papers,
}
head = ("/* ==========================================================================\n"
        "   DeFi Library: the list of papers. This file is written by the library's build\n"
        "   script from Crossref and OpenAlex records; edit the curation file, not this one.\n"
        "   t title, a authors, j journal, y year, d date, v volume, i issue, p pages,\n"
        "   doi, c citations (OpenAlex), k topics\n"
        "   ========================================================================== */\n")
with open(OUT, "w", encoding="utf-8", newline="\n") as fh:
    fh.write(head + "window.LIBRARY = {\n")
    fh.write('  "updated": %s,\n' % json.dumps(doc["updated"]))
    fh.write('  "journals": %s,\n' % json.dumps(doc["journals"], ensure_ascii=False))
    fh.write('  "topics": %s,\n' % json.dumps(doc["topics"], ensure_ascii=False))
    fh.write('  "papers": [\n')
    fh.write(",\n".join("    " + json.dumps(p, ensure_ascii=False) for p in papers))
    fh.write("\n  ]\n};\n")

by = {}
for p in papers:
    by[p["j"]] = by.get(p["j"], 0) + 1
print("papers:", len(papers), "| by journal:", {c: by.get(c, 0) for c, _, _ in JOURNALS})
print("no authors:", [p["doi"] for p in papers if not p["a"]])
print("topics set by rule, not by hand:", [p["doi"] for p in papers if p["doi"] not in cur.get("topics", {})])
print("no volume (forthcoming):", sum(1 for p in papers if not p["v"]))
print("written", OUT, os.path.getsize(OUT), "bytes")
if SHOW:
    for p in papers:
        print("%s %-4s v%s(%s) %-9s c%-5s %-28s | %s | %s" % (p["y"], p["j"], p["v"] or "-", p["i"] or "-", p["p"][:9], p["c"], ",".join(p["k"]), "; ".join(p["a"])[:40], p["t"][:70]))
