"""Match the full Crossref lists against DeFi terms and merge with the OpenAlex candidates.

Writes <work_dir>/candidates.json and prints one line per candidate for review.
usage: python defi_match.py <crossref_dir> <openalex_dir> <work_dir>
"""
import glob
import html
import json
import os
import re
import sys

CR_DIR, OA_DIR, WORK = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(WORK, exist_ok=True)

STRONG = [
    r"bitcoins?", r"blockchains?", r"block[- ]chains?", r"crypto[- ]?currenc(?:y|ies)", r"crypto[- ]?assets?", r"cryptos?",
    r"ethereum", r"stable[- ]?coins?", r"initial coin offerings?", r"tokeni[sz]ation", r"tokeni[sz]ed?", r"tokenomics",
    r"smart contracts?", r"decentrali[sz]ed finance", r"defi", r"decentrali[sz]ed exchanges?", r"automated market mak(?:er|ers|ing)",
    r"distributed ledgers?", r"digital currenc(?:y|ies)", r"cbdcs?", r"central bank digital", r"nfts?", r"non-?fungible",
    r"prediction markets?", r"proof[- ]of[- ](?:work|stake)", r"mining pools?", r"ransomware", r"darknet", r"dark web",
    r"digital assets?", r"uniswap", r"decentrali[sz]ed autonomous", r"daos?", r"dogecoin", r"utility tokens?", r"security tokens?",
    r"token (?:offering|sale|holder|issuance|price|value)s?", r"crypto[- ]?tokens?", r"permissionless", r"on-chain", r"satoshi",
    r"maximal extractable value", r"lightning network", r"iowa electronic markets?", r"information markets?", r"digital money",
    r"digital tokens?", r"token-based", r"crypto[- ](?:exchange|market|mining|trading|carry|wash)\w*", r"cryptomining", r"polymarket", r"kalshi",
]
WEAK = [r"tokens?", r"icos?", r"tether", r"coins?", r"miners?", r"mining", r"wash trading", r"betting markets?", r"fintech"]
RX_STRONG = re.compile(r"(?<![A-Za-z])(?:%s)(?![A-Za-z])" % "|".join(STRONG), re.I)
RX_WEAK = re.compile(r"(?<![A-Za-z])(?:%s)(?![A-Za-z])" % "|".join(WEAK), re.I)
SKIP_TITLE = re.compile(r"^(issue information|front matter|back matter|editorial board|management insights|erratum|corrigendum|correction|retraction|announcements?|"
                        r"report of the|call for papers|referees?|reviewers?|acknowledg|in memoriam|miscellanea|contents|index)", re.I)


def clean(s):
    s = re.sub(r"<[^>]+>", " ", s or "")
    return re.sub(r"\s+", " ", html.unescape(s)).strip()


def year_of(it):
    for k in ("published-print", "issued", "published-online"):
        dp = (it.get(k) or {}).get("date-parts") or [[None]]
        if dp[0] and dp[0][0]:
            return dp[0][0]
    return None


cands, totals = {}, {}
for path in sorted(glob.glob(os.path.join(CR_DIR, "*.jsonl"))):
    code = os.path.basename(path)[:-6]
    n = hit = 0
    with open(path, encoding="utf-8") as fh:
        for line in fh:
            it = json.loads(line)
            n += 1
            title = clean((it.get("title") or [""])[0])
            if not title or SKIP_TITLE.match(title):
                continue
            abstract = clean(it.get("abstract"))
            t_strong = sorted({m.group(0).lower() for m in RX_STRONG.finditer(title)})
            a_strong = sorted({m.group(0).lower() for m in RX_STRONG.finditer(abstract)})
            t_weak = sorted({m.group(0).lower() for m in RX_WEAK.finditer(title)})
            if not (t_strong or a_strong):
                continue
            hit += 1
            doi = it["DOI"].lower()
            cands[doi] = {"doi": doi, "j": code, "y": year_of(it), "title": title, "src": ["crossref"],
                          "t": t_strong, "a": a_strong, "w": t_weak, "abs": bool(abstract)}
    totals[code] = (n, hit)

for path in sorted(glob.glob(os.path.join(OA_DIR, "*.json"))):
    with open(path, encoding="utf-8") as fh:
        d = json.load(fh)
    for w in d["results"]:
        doi = (w.get("doi") or "").replace("https://doi.org/", "").lower()
        if not doi:
            continue
        title = clean(w.get("title"))
        if doi in cands:
            cands[doi]["src"].append("openalex")
        else:
            cands[doi] = {"doi": doi, "j": d["code"], "y": w.get("publication_year"), "title": title, "src": ["openalex"],
                          "t": sorted({m.group(0).lower() for m in RX_STRONG.finditer(title)}), "a": ["(openalex abstract)"],
                          "w": [], "abs": bool(w.get("abstract_inverted_index"))}

with open(os.path.join(WORK, "candidates.json"), "w", encoding="utf-8") as fh:
    json.dump(sorted(cands.values(), key=lambda c: (c["j"], -(c["y"] or 0), c["title"])), fh, ensure_ascii=False, indent=0)

print("journal: articles listed since 2000 / matched by Crossref text")
for code, (n, hit) in totals.items():
    print("  %-5s %6d / %d" % (code, n, hit))
print("candidates in all:", len(cands))
order = ["JAE", "JAR", "RAST", "TAR", "CAR", "JF", "JFE", "RFS", "JFQA", "RF", "MS", "JIBS"]
for code in order:
    rows = sorted((c for c in cands.values() if c["j"] == code), key=lambda c: (-(c["y"] or 0), c["title"]))
    print("== %s (%d)" % (code, len(rows)))
    for c in rows:
        flag = ("T" if c["t"] else "-") + ("A" if c["a"] else "-") + ("x" if "openalex" in c["src"] and "crossref" not in c["src"] else ("b" if len(c["src"]) > 1 else "c"))
        why = ",".join(c["t"] or c["a"])[:38]
        print("  %s %s %-38s | %s | %s" % (c["y"], flag, why, c["doi"], c["title"][:105]))
