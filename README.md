# danielrabetti.me

A static site: plain HTML, CSS and JavaScript, with no build step and no dependencies to install.

```
index.html      the home page: the opening screen and its buttons (the "Covered by" strip and the live
                Singapore panel are archived in a <template> at the end of index.html)
cv/             the "Me" page: About, Highlights, Research (published papers), Working papers, Placements,
                Media, Talks and Singapore
assets/         photos and the map outlines
css/style.css   design; colours and fonts are the tokens at the top
js/data.js      ALL lists: papers, working papers, placements, highlights, press, social, events, videos, journey
js/main.js      rendering and effects
js/globe.js     the globe of host cities
js/sgmap.js     the live map of Singapore (archived with its panel, so not loaded at the moment)
js/alerts.js    the email-alert sign-up form (see "Email alerts")
alerts/         the page where people confirm and unsubscribe, the privacy note, and the alerts script
blog/           the blog: its list page, one page per article, and posts.js (the list of articles)
library/        the DeFi Library (behind a password): its page, the encrypted lists and tools/ (the scripts that build them)
```

## Updating content

Edit `js/data.js` and save.

- **New upcoming event**: add a line to `events.upcoming` with `start` and `end` as `YYYY-MM-DD`.
  Once the end date passes it moves into the archive under its year by itself.
- **New past talk**: add an `e(year, "title", "City", "Country", { m: "Mar", url: "...", award: true, role: "Panelist" })`
  line to `events.academic`. A city appears on the globe when it is listed in `cities` at the bottom of the file
  (latitude, longitude).
- **New published paper**: add an entry at the top of `papers` (year, journal, title, coauthors, link). The journal
  chips above the list are counted from it.
- **New working paper**: add an entry to `workingPapers` (title, coauthors, and optionally `url` and `awards`).
  When a paper is published, move it to `papers`.
- **New placement**: add a line to `placements` (year, name, where from, where to, role). Honors theses and
  their prizes are the `theses` list below it.
- **New press item, highlight or video**: add an entry to `press`, `highlights` or `videos` (a video needs only its YouTube id).
- The BizBeat banner under Media is in `cv/index.html`; its title and link are `journey.feature` in `js/data.js`.
- Change `profile.updated` for the "Last update" line in the footer.
- After changing `css/style.css` or a file in `js/`, raise the `?v=` number on its lines in `index.html` and
  `cv/index.html` (near the top and at the bottom; the blog and library pages also load `style.css`).
  Otherwise returning visitors keep the old file for a few minutes.

The home page and the CV page share `js/data.js` and `js/main.js`. The lists in `data.js` appear on the CV page;
the home page uses none of them while its "Covered by" strip (the `marquee` list) is archived. The fixed text of the CV sections (About facts,
section headings) is in `cv/index.html`.

## Student programs panel

The "Executive Education and Master programs" panel beside the bio is in `index.html` (search for `programs`).
Its three course buttons are switched off for now. When a course page exists, replace that course's
`<button class="prog" ... disabled>` with `<a class="prog" href="...">` and its closing tag with `</a>`.

## Preview on this computer

From this folder:

```
python -m http.server 4173
```

Then open http://localhost:4173.

## Publishing

The site is served by GitHub Pages from the `main` branch of this repository. Every push to `main` is live
within a minute or two:

```
git add -A
git commit -m "Update events"
git push
```

## Blog

**Archived for now (12 December 2026, at the author's request):** no page links to the blog any more. The links are
HTML comments marked "ARCHIVED" in `index.html` (top menu, phone menu, opening-screen button), `library/index.html`
and `alerts/index.html` (top bar and footer); the blog pages themselves stay in `blog/` and still open from a direct
link. To bring the blog back, turn those comments back into links (and renumber the phone menu: Ledger Lines is 01).

The amber "Ledger Lines" button on the opening screen leads to `blog/`. That page and the "All articles" list under
every article are drawn from one list, `blog/posts.js`, newest first.

**Withdrawn for now (10 December 2026, at the author's request):** "Should stock markets ever close?" and "Who
gains when a bank's AI learns from its clients?". Their pages, share pictures and list entries are off the site; the
build scripts stay in `blog/tools/`. To bring one back, restore its files from commit 5d0f8b0, for example
`git checkout 5d0f8b0 -- blog/should-stock-markets-ever-close.html blog/share/should-stock-markets-ever-close.png`, and put
its block back at the top of `blog/posts.js` (the blocks are in `blog/posts.js` at that commit).

The blog is called **Ledger Lines**. The buttons and menu links that lead to it carry the name (home page,
blog page, library page). The name is also written in four places: the heading and title of
`blog/index.html`, `BLOG` near the top of `blog/blog.js` (the source named in every article's citation), and on
each article page the line above its title and the `og:site_name` and `isPartOf` lines in its head.

To add an article, add a block at the top of `blog/posts.js` with its `title`, `date` (YYYY-MM-DD), `url` and a
one or two sentence `summary`:

- an article published elsewhere: put its full web address in `url`, and the blog links out to it;
- an article that should live on this site: it needs its own page in `blog/` (copy the structure of an existing
  article page), and `url` is that file's name.

Every article page shows its views, a Like button, share buttons (LinkedIn, X, WeChat, Facebook, copy link) and
a "How to cite this article" box. `blog/blog.js` draws them into two empty elements on the page
(`<div data-post-bar></div>` under the byline and `<div data-post-end></div>` after the text).

- Views and likes are kept by a free public counter, abacus.jasoncameron.dev, because the site has no server.
  A visit counts once per browser every 12 hours; a like is remembered in the visitor's browser. If the counter
  cannot be reached the numbers are hidden. A counter that nobody touches for about six months is reset by that
  service.
- WeChat has no share link, so its button shows a QR code of the article's address.
- The picture that social networks show for a shared article is `blog/share/<article>.png` (1200 x 630). It is
  drawn by `blog/share/make_share_image.py` (Python with Pillow; the command is at the top of that file).

A link to a private Claude document does not work for visitors, so such an article has to be turned into a page
here. Every article so far was converted that way, with its figures redrawn from the document's own chart data.
The scripts are in `blog/tools/`: `doc_to_blocks.py` turns the document's Word export into a list of paragraphs
and tables with their formatting and links, and one `build_<article>.py` per article writes the page from that
list (it holds that article's figures, and takes everything outside the article from an existing article page). For a new article: copy the build script, change the name, date, keywords and figures,
add the block to `posts.js`, draw the share picture, and raise the `?v=` numbers of the files that changed.

## DeFi Library

The teal "DeFi Library" button on the opening screen leads to `library/`: a searchable list of published papers on
blockchain, crypto assets, digital money and DeFi in thirteen journals (the accounting and finance journals of the
FT50 list, plus Management Science and JIBS), with filters by field, journal and topic.

**The library opens only with a password (14 December 2026, at the author's request).** GitHub Pages has no
logins and this repository is public, so the lists themselves are encrypted: the site carries only
`library/papers.enc.json` and `library/working.enc.json`, and `library/lock.js` opens them in the reader's browser
with the password. The plain lists and the two hand-review files (`papers.js`, `working.js`, `tools/curation.json`,
`tools/curation_wp.json`) stay on the author's computer; `.gitignore` keeps them out of GitHub, and their encrypted
copies here are the backup. The password is in no file: ask the author.

- After any change to one of the four files, or to change the password: `python library/tools/8_lock.py lock`, then
  raise `DATA_VERSION` in `library/lock.js` and the `?v=` of `lock.js` in `library/index.html`.
- On a new computer: `python library/tools/8_lock.py unlock` writes the plain files back.
- The versions of this repository before 14 December 2026 still hold the plain lists.
- To open the library to everyone again: remove the four files from `.gitignore`, delete the `liblock` section and
  the `is-locked` class in `library/index.html`, and load `papers.js`, `working.js`, `library.js`, `network.js` and
  `alerts.js` there in place of `lock.js` (see the page at commit 32af9e6).

The list is `library/papers.js`. It is not edited by hand: it is built from Crossref and OpenAlex records by the
scripts in `library/tools/`, and the hand review (which candidates to drop, which to add, each paper's topics)
lives in `library/tools/curation.json`. See `library/tools/README.md` for the steps.

Working papers are a second list, `library/working.js`, shown by the "Working papers" switch under the title (or
at `library/#working-papers`): NBER working papers and SSRN papers cited at least 25 times, reviewed by hand in
`library/tools/curation_wp.json`. The two lists keep separate counts and charts.

The "Papers per year" chart above the list is drawn by `library/library.js` from the same `papers.js`, so it needs
no upkeep: it follows the search and the filters, a column picks that year in the list, and "Show the numbers"
gives the counts as a table. It starts in 2013 (`CHART_FROM` in `library.js`). Its column colour is set at the top of the `.libchart` rules in `library/library.css`
(one teal per theme, each checked for contrast against its background).

The "DeFi Network" beside the title (December 2026) is the co-author network of the published papers, drawn by
`library/network.js` from the same `papers.js`, so it needs no upkeep. Each author is a node; two authors are linked
when they wrote a paper together. Colour is the field of most of an author's papers; size is the number of
co-authors, papers, or "bridging" (betweenness centrality, scaled so the top author scores 100). The layout is a
small force simulation in that file (no library). Selecting an author lists their papers (the two scripts talk
through the `library:drawn` and `library:author` events), and authors outside the current filters are dimmed. The
corner button opens it full screen, with zoom, a ranking, the picked author's papers and a table. Names are taken
as the journals spell them, so one person under two spellings shows as two nodes.

The "Top 20 authors" chart is RETIRED FOR NOW (December 2026): its block sits in `<template id="archivedCharts">`
at the end of `library/index.html`, and the comment there says how to bring it back. When it is on the page it
sits under the year chart (published papers only), is drawn the same way and needs no upkeep. Its
"Papers" and "Citations" buttons choose what it ranks by; its Field, Journal, Topic and Year menus set the same
filters as the buttons at the top of the page; a row picks that author in the list. An author is counted under one
exact spelling of the name, so when a publisher's record spells someone differently, add the variant to `authors`
in `library/tools/curation.json` (or `curation_wp.json`) and rebuild.

## Email alerts

Visitors can ask for an email when a new Ledger Lines article appears or new papers enter the DeFi Library. The form
asks for name, email, institution and the alerts wanted. It opens by itself on a first visit to the blog or the library
("Not now" is remembered for 60 days, a sign-up for good), and the "Email me" buttons on the blog page, under every
article and on the library page open it again.

- `js/alerts.js` draws the form and the page `alerts/`, where people confirm and unsubscribe from the links in the
  emails. `ALERTS_URL` at its top is the address of the script below; while it is empty, nothing about alerts shows on
  the site. On this computer, `?alerts-test` at the end of a blog or library address shows the form without sending
  anything (`?alerts-test=popup` also opens the pop-up).
- `alerts/script/Code.gs` is a Google Apps Script that lives in a Google Sheet in the author's account. It stores the
  sign-ups, sends a confirmation email, checks the website every six hours, and sends the alerts from his Gmail
  (about 100 recipients a day; the rest wait for the next run). `alerts/script/SETUP.md` gives the setup steps.
- The script reads `blog/posts.js`, `library/papers.js` and `library/working.js` as JSON, so `posts.js` must stay
  strict JSON (keys in double quotes, no comma after the last item). Since the library went behind a password, its two
  lists are no longer online in plain form, so the library part of the script must be reworked before alerts start.
- The privacy note is the second half of `alerts/index.html`.

## Resume (the CV as a PDF)

The "Resume" button on the opening screen downloads `assets/Daniel-Rabetti-CV.pdf`. To update the CV, save the
new PDF under that same name. The file is public: anything in it (phone number, addresses) can be read by anyone.

## Live map of Singapore

RETIRED FOR NOW (December 2026), together with the "Covered by" strip: both blocks sit in the
`<template id="archivedSections">` at the end of `index.html`, where nothing is shown, loaded or run, and the
`js/sgmap.js` line is off the page. The comment above the template says how to bring them back. The rest of this
section describes the panel as it works when it is on the page.

The "Singapore, right now" panel on the home page (under the "Covered by" strip) is drawn by `js/sgmap.js`. While the panel is on
screen, the visitor's browser reads Singapore's open data from data.gov.sg (no key needed): available taxis,
the two-hour forecast by area, rainfall and temperature. Taxis refresh every minute, the rest every 5 to 10
minutes.

The "Next event" box, the amber diamonds on the map and the "Coming events" list are NOT live. They come from
the `sgEvents` list in `js/data.js`: a snapshot of the "Top Picks" on ticketmaster.sg, read by hand on the
`asOf` date (that site refuses automatic reading). An event disappears by itself after its last day; to refresh,
replace the list, set `asOf`, and add each new venue's latitude and longitude to `venues`.

The island behind the dots is drawn from `assets/sg-areas.json`: the planning-area boundaries of URA's Master
Plan 2019 (from data.gov.sg, Singapore Open Data Licence), simplified from 2 MB to 36 KB.

There is nothing to update by hand. If a feed stops answering, its figure keeps the last reading and the line
under the map says so. If data.gov.sg ever moves a feed, the addresses are in the `feeds` list near the end of
`js/sgmap.js`. To remove the panel, delete the `<section class="sgnow" ...>` block in `index.html`.

## Photos

The portrait and the four Singapore photos are in `assets/`. One of the four, the AI for Finance Leaders group
photo, is retired for now: its entry in the `journey` list carries `archived: true`, and deleting that line brings
the photo and its text back. To replace one, save the new file under the same
name, or change the `src` in `index.html` (portrait) or the `img` line in `js/data.js` (the `journey` list, shown in the Singapore section).

`assets/land-110m.json` is the land outline for the globe (Natural Earth, from the public `world-atlas` package).

Still loaded from other servers: the fonts (Google Fonts) and, when a visitor plays a recorded talk, the YouTube
player. Recorded talks are a plain list (no video pictures), so nothing is fetched from YouTube before that. The
live figures for the Singapore map (data.gov.sg) are read only while that panel is on the page.
