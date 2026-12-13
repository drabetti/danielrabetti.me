"""Collect candidate DeFi papers from OpenAlex, one query per journal (title and abstract search).

Raw answers are kept in <out_dir> so that nothing has to be asked twice: a journal whose
file already exists is skipped.

usage: python defi_harvest.py <out_dir>
"""
import json
import os
import sys
import time
import urllib.parse
import urllib.request

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
KEY = os.environ.get("OPENALEX_API_KEY", "")

JOURNALS = [
    ("JAE", "Journal of Accounting and Economics", "0165-4101", "Accounting"),
    ("JAR", "Journal of Accounting Research", "0021-8456", "Accounting"),
    ("RAST", "Review of Accounting Studies", "1380-6653", "Accounting"),
    ("TAR", "The Accounting Review", "0001-4826", "Accounting"),
    ("CAR", "Contemporary Accounting Research", "0823-9150", "Accounting"),
    ("AOS", "Accounting, Organizations and Society", "0361-3682", "Accounting"),
    ("JF", "The Journal of Finance", "0022-1082", "Finance"),
    ("JFE", "Journal of Financial Economics", "0304-405X", "Finance"),
    ("RFS", "The Review of Financial Studies", "0893-9454", "Finance"),
    ("JFQA", "Journal of Financial and Quantitative Analysis", "0022-1090", "Finance"),
    ("RF", "Review of Finance", "1572-3097", "Finance"),
    ("MS", "Management Science", "0025-1909", "Management"),
    ("JIBS", "Journal of International Business Studies", "0047-2506", "Management"),
]

TERMS = [
    "bitcoin", "blockchain", "cryptocurrency", "cryptocurrencies", "crypto", "cryptoasset", "cryptoassets",
    "ethereum", "stablecoin", "stablecoins", '"initial coin offering"', '"initial coin offerings"', "ICO", "ICOs",
    "tokenization", "tokenized", "tokenomics", "token", "tokens", '"smart contract"', '"smart contracts"',
    '"decentralized finance"', "DeFi", '"decentralized exchange"', '"decentralized exchanges"',
    '"automated market maker"', '"distributed ledger"', '"digital currency"', '"digital currencies"', "CBDC",
    "NFT", "NFTs", '"non-fungible"', '"prediction market"', '"prediction markets"', '"proof-of-work"',
    '"proof-of-stake"', '"mining pool"', '"mining pools"', "ransomware", "darknet", '"dark web"',
    '"digital asset"', '"digital assets"', "Tether", "Uniswap", '"decentralized autonomous"', "dogecoin",
    '"crypto exchange"', '"crypto exchanges"', '"betting market"', '"betting markets"',
]
SEARCH = " OR ".join(TERMS)
SELECT = "id,doi,title,publication_year,publication_date,type,authorships,biblio,cited_by_count,primary_location,abstract_inverted_index"


def ask(issn, page):
    q = {
        "filter": "primary_location.source.issn:%s,title_and_abstract.search:%s" % (issn, SEARCH),
        "per-page": "200", "page": str(page), "select": SELECT, "sort": "publication_date:desc",
    }
    if KEY:
        q["api_key"] = KEY
    url = "https://api.openalex.org/works?" + urllib.parse.urlencode(q)
    req = urllib.request.Request(url, headers={"User-Agent": "library-builder/1.0"})
    with urllib.request.urlopen(req, timeout=90) as r:
        left = r.headers.get("X-RateLimit-Remaining")
        return json.loads(r.read()), left


total = 0
for code, name, issn, field in JOURNALS:
    path = os.path.join(OUT, code + ".json")
    if os.path.exists(path):
        with open(path, encoding="utf-8") as fh:
            n = len(json.load(fh)["results"])
        print("%-5s kept from an earlier run: %d" % (code, n))
        total += n
        continue
    results, page, left = [], 1, None
    while True:
        data, left = ask(issn, page)
        results += data["results"]
        count = data["meta"]["count"]
        if len(results) >= count or not data["results"]:
            break
        page += 1
        time.sleep(1.2)
    with open(path, "w", encoding="utf-8") as fh:
        json.dump({"code": code, "journal": name, "issn": issn, "field": field, "count": count, "results": results}, fh)
    print("%-5s %-48s found %4d (pages %d) | credits left today: %s" % (code, name, len(results), page, left))
    total += len(results)
    time.sleep(1.2)
print("total candidates:", total)
