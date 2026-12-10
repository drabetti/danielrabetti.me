"""Collect candidate working papers from OpenAlex: NBER working papers and SSRN papers.

The same search terms as for the journals (step 1), asked of the title and abstract.
NBER papers are found by their DOI prefix (10.3386). SSRN holds more than a million papers
and about 16,000 match the terms, so only the ones cited at least SSRN_MIN_CITES times are
collected; lower the number to widen the net. A recent paper has had little time to be cited,
so papers dated SSRN_RECENT_FROM or later are collected from SSRN_RECENT_MIN_CITES citations
(a second file, SSRN_recent.json; step 6 reads both and checks the posting date).

Raw answers are kept in <out_dir>: a source whose file already exists is skipped.
usage: python 5_search_working.py <out_dir>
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
SSRN_MIN_CITES = 25
SSRN_RECENT_FROM = "2025-01-01"      # keep these three in step with 6_match_working.py and 7_build_working.py
SSRN_RECENT_MIN_CITES = 5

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
SELECT = "id,doi,title,publication_year,publication_date,type,authorships,cited_by_count,primary_location,abstract_inverted_index"
SOURCES = [
    ("NBER", "NBER Working Paper Series", "doi_starts_with:10.3386"),
    ("SSRN", "SSRN", "primary_location.source.issn:1556-5068,cited_by_count:>%d" % (SSRN_MIN_CITES - 1)),
    ("SSRN_recent", "SSRN", "primary_location.source.issn:1556-5068,from_publication_date:%s,cited_by_count:>%d" % (
        SSRN_RECENT_FROM, SSRN_RECENT_MIN_CITES - 1)),
]


def ask(flt, page):
    q = {"filter": flt + ",title_and_abstract.search:" + SEARCH, "per-page": "200", "page": str(page),
         "select": SELECT, "sort": "cited_by_count:desc"}
    if KEY:
        q["api_key"] = KEY
    req = urllib.request.Request("https://api.openalex.org/works?" + urllib.parse.urlencode(q), headers={"User-Agent": "library-builder/1.0"})
    with urllib.request.urlopen(req, timeout=120) as r:
        return json.loads(r.read()), r.headers.get("X-RateLimit-Remaining")


for code, name, flt in SOURCES:
    path = os.path.join(OUT, code + ".json")
    if os.path.exists(path):
        with open(path, encoding="utf-8") as fh:
            print("%-11s kept from an earlier run: %d" % (code, len(json.load(fh)["results"])))
        continue
    results, page, left, count = [], 1, None, 0
    while True:
        data, left = ask(flt, page)
        results += data["results"]
        count = data["meta"]["count"]
        if len(results) >= count or not data["results"]:
            break
        page += 1
        time.sleep(1.2)
    with open(path, "w", encoding="utf-8") as fh:
        json.dump({"code": code, "source": name, "filter": flt, "count": count, "results": results}, fh)
    print("%-11s found %5d (pages %d) | credits left today: %s" % (code, len(results), page, left))
    time.sleep(1.2)
