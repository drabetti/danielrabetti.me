# Rebuilding the DeFi Library

`library/papers.js` is written by these scripts. Nothing here runs on the website.

The library is behind a password. `papers.js`, `working.js`, `curation.json` and `curation_wp.json` stay on the
author's computer, and only their encrypted copies (`*.enc.json`) are published. **After every rebuild run
`python 8_lock.py lock`** (it asks for the password and needs the package `cryptography`) and raise `DATA_VERSION`
in `library/lock.js`. `python 8_lock.py check` shows whether the copies are up to date, and `unlock` writes the
plain files back on a new computer.

The four steps, from this folder (Python 3, no packages to install). `WORK` is any empty folder outside the site:

```
python 1_search_openalex.py WORK/openalex
python 2_list_crossref.py   WORK/crossref
python 3_match.py           WORK/crossref WORK/openalex WORK
python 4_build.py           WORK/crossref WORK/openalex WORK ../papers.js --print
```

1. Asks OpenAlex for articles in the library's journals whose title or abstract names a DeFi term.
2. Lists every article of the library's journals since 2000 from Crossref (about 28,000 records, a few minutes).
3. Matches the Crossref titles and abstracts against the terms and merges both sources into `WORK/candidates.json`.
   It prints every candidate: read the list.
4. Applies `curation.json` and writes `papers.js`.

## The hand review: `curation.json`

- `exclude`: DOIs that matched a term but do not belong (for example "ICO" meaning internal control opinion).
  Prediction-market papers belong only when they concern crypto or blockchain; the others go here. The search
  still looks for "prediction market" so that a crypto-related one is not missed.
- `include`: DOIs to add that the terms miss. The paper must be in one of the library's journals.
- `topics`: the topics of each paper, set by hand. A paper without an entry gets topics from keyword rules, and
  step 4 prints its DOI so that it can be set.
- `authors`: corrections to names as the publisher's record gives them.
- `fields`: the field of an author who has stated it (Daniel Rabetti: Accounting, 14 Dec 2026). The DeFi
  Network otherwise colours an author by the field of most of the author's papers; step 4 copies this map
  into `papers.js` as `fields`.

After a rebuild, run `8_lock.py lock` and raise `DATA_VERSION` in `library/lock.js`.

## Working papers: `working.js`

The working papers (NBER, SSRN papers cited at least 25 times, and SSRN papers dated 2025 or later cited at least
5 times) are a second list with its own file and its
own hand review. From this folder:

```
python 5_search_working.py WORK/wp
python 6_match_working.py  WORK/wp WORK
python 7_build_working.py  WORK ../papers.js ../working.js --print
```

5. Asks OpenAlex for NBER working papers (DOI prefix 10.3386) and for SSRN papers above the citation bar
   (`SSRN_MIN_CITES` in steps 5 and 7) whose title or abstract names a DeFi term. Recent papers have had little
   time to be cited, so SSRN papers dated `SSRN_RECENT_FROM` (2025) or later are asked for a second time with a
   lower bar, `SSRN_RECENT_MIN_CITES` (5), into `SSRN_recent.json`. OpenAlex dates most SSRN papers 1 January of
   their year; the SSRN numbers of that pull (5,000,000 and up) confirm they were posted from late 2024 on.
6. Merges a paper that is on both NBER and SSRN and prints every candidate: read the list. SSRN can hold a title
   more than once. Records that share an author are one paper posted again, and one record is kept whole (an SSRN
   DOI first, then the most cited). Records that share no author are different papers, or a copy someone else
   uploaded (the Bitcoin white paper has two such copies): the script lists these titles first, and each record is
   then judged on its own.
7. Applies `curation_wp.json` and writes `working.js`. A working paper whose title is also in `papers.js` gets a
   "Published in" pointer and that paper's topics.

`curation_wp.json` lists every candidate under `include` or `exclude` by DOI; step 7 prints the candidates that are
in neither list and leaves them out, so a rerun shows what is new. Its note states the rules. Topics come from
keyword rules on the title (`terms.py`); `topics` in the file overrides them for a paper, and `authors` corrects
names. `manual` adds a paper that is on SSRN or NBER but missing from OpenAlex (Code-Washing, SSRN 5068292, is one):
give its DOI, title, authors and date from its Crossref record (https://api.crossref.org/works/<DOI>). After a rebuild, run `8_lock.py lock` and raise `DATA_VERSION` in `library/lock.js`.

SSRN has no public list of its papers, so OpenAlex is the only source here, and most SSRN records carry no
abstract: a paper is found by its title. Counts on 10 December 2026: 15,921 SSRN papers match the terms; 593 are
cited 25 times or more, 1,453 10 times or more, 2,484 5 times or more, and 286 of those dated 2025 or later are cited
5 times or more.

## Limits worth knowing

- OpenAlex gives only a few dozen free requests a day without a key. A free key (set it in the environment
  variable `OPENALEX_API_KEY`) lifts that.
- Elsevier journals (JFE, JAE, AOS) do not publish abstracts to Crossref, and OpenAlex holds only some of them, so a
  paper in those journals that does not name its subject in the title can be missed. Add it with `include`.
- To add a journal, add its code, name, ISSN and field to the `JOURNALS` lists in steps 1, 2 and 4 (and its code
  to the print order at the end of step 3), then name it in the "About this library" note of `library/index.html`.
- The rule for journals (set by the author, 14 December 2026): the accounting and finance journals of the
  Financial Times FT50 list (https://www.ft.com/ft50-journals, revised April 2026), plus Management Science and the
  Journal of International Business Studies. That gives JAE, JAR, RAST, TAR, CAR, AOS; JF, JFE, RFS, JFQA, RF; MS
  and JIBS (JIBS added December 2026). Few JIBS records carry an abstract in Crossref or OpenAlex, so its
  candidates were also checked with an OpenAlex full-text search (`fulltext.search`) and read by title.
- AOS (Accounting, Organizations and Society, added 14 December 2026): Crossref holds no AOS abstract (0 of 1,285
  articles since 2000), so no title matched a term. Its candidates were found with ScienceDirect's own search of
  title, abstract and keywords (the `tak` field, all the step-1 terms, run in a browser), which returned one paper,
  Matringe and Power (2024), added with `include`. Step 1 had not yet asked OpenAlex about AOS (the keyless daily
  credits had run out), so `AOS.json` comes on the next full run; read its candidates then.
