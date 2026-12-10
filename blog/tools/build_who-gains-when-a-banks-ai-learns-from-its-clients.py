"""Build blog/who-gains-when-a-banks-ai-learns-from-its-clients.html from the Claude Doc export
(blocks.json, written by doc_to_blocks.py) and the doc's two figures. The text and the table are taken
as they are; the figures are redrawn as inline SVG from the doc's own data and layout. Everything outside
the article (head, bars, footer) comes from an existing article page, the template.

usage: python build_who-gains-when-a-banks-ai-learns-from-its-clients.py <blocks.json> <site folder>
"""
import io, json, re, sys
from decimal import Decimal, ROUND_HALF_UP

BLOCKS, SITE = sys.argv[1], sys.argv[2].rstrip("/") + "/"
SLUG = "who-gains-when-a-banks-ai-learns-from-its-clients"
TEMPLATE = "is-it-really-the-end-of-bitcoin"
DATE, DATE_TEXT = "2026-12-10", "10 December 2026"
KEYWORDS = ["Artificial intelligence", "Market making", "Order flow", "Dealer banks", "Tokenised stocks", "Financial stability"]

blocks = json.load(io.open(BLOCKS, encoding="utf-8"))
esc = lambda s: s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
att = lambda s: esc(s).replace('"', "&quot;")
text_of = lambda b: "".join(r["t"] for r in b["runs"])


def inline(runs, drop_italic=False):
    """Runs to HTML; neighbours with the same formatting are joined first."""
    merged = []
    for r in runs:
        key = (r["b"], r["i"] and not drop_italic, r["href"])
        if merged and merged[-1][0] == key:
            merged[-1][1] += r["t"]
        else:
            merged.append([key, r["t"]])
    out = ""
    for (b, i, href), t in merged:
        h = esc(t)
        if i:
            h = "<em>" + h + "</em>"
        if b:
            h = "<b>" + h + "</b>"
        if href:
            h = '<a href="' + att(href) + '" target="_blank" rel="noopener">' + h + "</a>"
        out += h
    return out.strip()


def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


# ---------------------------------------------------------------- figures
n1 = lambda v: ("%.1f" % v).rstrip("0").rstrip(".")
T1, T2 = 'class="c-t1"', 'class="c-t2"'


def text(x, y, s, cls=T1, size=None, weight=None, anchor=None):
    return '<text x="%s" y="%s" %s%s%s%s>%s</text>' % (
        n1(x), n1(y), cls, ' font-size="%s"' % size if size else "", ' font-weight="%s"' % weight if weight else "",
        ' text-anchor="%s"' % anchor if anchor else "", esc(s))


def rect(x, y, w, h, cls, tip):
    return '<rect x="%s" y="%s" width="%s" height="%s" rx="2" class="%s"><title>%s</title></rect>' % (n1(x), n1(y), n1(w), n1(h), cls, esc(tip))


def svg(w, h, label, body, size=12):
    return '<svg viewBox="0 0 %d %d" role="img" aria-label="%s" font-size="%s">%s</svg>' % (w, h, att(label), size, body)


def figure1():
    """The data feedback loop: four boxes around a centre label, joined by curved arrows."""
    cx, W, H, yA, yM, yB, xL, xR = 380, 240, 72, 118, 278, 438, 150, 610

    def box(x, y, main):
        if main:
            return '<rect x="%s" y="%s" width="%d" height="%d" rx="8" class="f-blue s-blue" fill-opacity=".12" stroke-width="2"/>' % (n1(x - W / 2), n1(y - H / 2), W, H)
        return '<rect x="%s" y="%s" width="%d" height="%d" rx="8" fill="none" class="s-grey" stroke-width="1.25"/>' % (n1(x - W / 2), n1(y - H / 2), W, H)

    def node(x, y, name, l1, l2, main=False):
        cls = T1 if main else T2
        return box(x, y, main) + text(x, y - 12, name, weight=600, anchor="middle") + \
            text(x, y + 4, l1, cls, size=11.5, anchor="middle") + text(x, y + 20, l2, cls, size=11.5, anchor="middle")

    arrows = ["M%s %s Q%s %s %s %s" % (n1(cx + W / 2 + 2), yA, xR, yA, xR, n1(yM - H / 2 - 2)),
              "M%s %s Q%s %s %s %s" % (xR, n1(yM + H / 2 + 2), xR, yB, n1(cx + W / 2 + 2), yB),
              "M%s %s Q%s %s %s %s" % (n1(cx - W / 2 - 2), yB, xL, yB, xL, n1(yM + H / 2 + 2)),
              "M%s %s Q%s %s %s %s" % (xL, n1(yM - H / 2 - 2), xL, yA, n1(cx - W / 2 - 2), yA)]
    o = ('<defs><marker id="loop-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">'
         '<path d="M0 0L10 5L0 10z" class="f-grey"/></marker></defs>')
    o += text(24, 30, "Client flow feeds the model, and better prices bring more flow", size=15, weight=600)
    o += text(24, 50, "A conceptual sketch of a dealer bank's data feedback loop", T2, size=11.5)
    o += "".join('<path d="%s" fill="none" class="s-grey" stroke-width="1.25" marker-end="url(#loop-arrow)"/>' % d for d in arrows)
    o += node(cx, yA, "Clients trade with the bank", "requests for quotes, trades, and", "orders across asset classes")
    o += node(xR, yM, "The bank records the flow", "quotes requested and declined,", "trades done, order books")
    o += node(cx, yB, "The model learns to forecast", "price moves across assets from", "the bank's own client data", main=True)
    o += node(xL, yM, "Better quotes and hedges", "tighter spreads can win clients;", "how much reaches them is open")
    o += text(cx, yM - 2, "More clients, more data", weight=600, anchor="middle") + text(cx, yM + 18, "the loop reinforces itself", T2, size=11.5, anchor="middle")
    return svg(760, 498, "Client flow feeds the model, and better prices bring more flow", o, size=13)


def figure2():
    rows = [("Programmatic", "automated trading", 4, 1), ("300 or more trades", "in the previous 30 days", 26, 0),
            ("14 to 299 trades", "in the previous 30 days", 270, 0), ("2 to 13 trades", "in the previous 30 days", 346, 0),
            ("One trade", "in the previous 30 days", 392, 0), ("No recent trade", "in the previous 30 days", 475, 0)]
    left, k, y0, step = 210, 0.98, 80, 40
    o = text(0, 18, "a) Automated accounts trade within minutes of the news, others after hours", size=15, weight=600)
    o += text(0, 38, "Median minutes from the earnings release to the account's first trade in the token", T2)
    o += '<line x1="%d" x2="%d" y1="%d" y2="%d" class="s-axis"/>' % (left, left, y0 - 18, y0 + 5 * step + 16)
    for i, (g, sub, lat, fast) in enumerate(rows):
        y = y0 + i * step
        w = max(lat * k, 2)
        o += text(0, y + 1, g, size=13, weight=600) + text(0, y + 16, sub, T2, size=11)
        o += rect(left, y - 8, w, 16, "f-blue" if fast else "f-grey", "%s: median of %d minutes" % (g, lat)) + text(left + w + 6, y + 4, "%d min" % lat)
    a = svg(760, 318, "Automated accounts trade within minutes of the news, others after hours", o)

    rows = [("Programmatic", 42.5, 1), ("300 or more trades", -13.0, 0), ("14 to 299 trades", -92.9, 0),
            ("2 to 13 trades", -107.9, 0), ("One trade", -128.6, 0), ("No recent trade", -156.9, 0)]
    whole = lambda v: str(Decimal(str(abs(v))).quantize(Decimal("1"), rounding=ROUND_HALF_UP))      # as the doc's chart rounds
    lab = lambda v: ("+" if v > 0 else "−") + whole(v)
    zero, k, y0, step = 560, 1.9, 84, 34
    o = text(0, 18, "b) Returns from trading on the news fall with the time accounts take", size=15, weight=600)
    o += text(0, 38, "Mean return on the amount traded, from the release to the next open, basis points before fees", T2)
    o += '<line x1="%d" x2="%d" y1="%d" y2="%d" class="s-axis"/>' % (zero, zero, y0 - 18, y0 + 5 * step + 16) + text(zero, y0 - 24, "0", T2, anchor="middle")
    for i, (g, ret, fast) in enumerate(rows):
        y = y0 + i * step
        o += text(0, y + 5, g, size=13, weight=600)
        o += rect(zero + ret * k if ret < 0 else zero, y - 8, abs(ret) * k, 16, "f-blue" if fast else "f-grey", "%s: %s basis points" % (g, lab(ret)))
        o += text(zero + ret * k - 6 if ret < 0 else zero + ret * k + 6, y + 4, lab(ret), anchor="end" if ret < 0 else "start")
    return a + svg(760, 300, "Returns from trading on the news fall with the time accounts take to trade", o)


FIGS = {1: figure1(), 2: figure2()}


def table_html(b):
    head, rows = b["rows"][0], b["rows"][1:]
    return ('<div class="tbl"><table><thead><tr>' + "".join("<th>" + inline(c) + "</th>" for c in head) + "</tr></thead><tbody>" +
            "".join("<tr>" + "".join("<td>" + inline(c) + "</td>" for c in r) + "</tr>" for r in rows) + "</tbody></table></div>")


# ---------------------------------------------------------------- the text
title = text_of(blocks[0]).strip()
assert blocks[0]["style"] == "Heading 1" and title == "Who gains when a bank's AI learns from its clients?", title
assert text_of(blocks[1]).startswith("Dec 10, 2026"), text_of(blocks[1])
assert all(r["i"] for r in blocks[2]["runs"])
lead = inline(blocks[2]["runs"], drop_italic=True)

body, refs, i, in_refs, seen = [], [], 3, False, []
while i < len(blocks):
    b = blocks[i]
    if b["style"] == "Table":
        raise SystemExit("a table without its caption at block %d" % i)
    t = text_of(b).strip()
    m = re.match(r"(Figure|Table) (\d)", t)
    if b["style"].startswith("Heading"):
        if t == "References":
            in_refs = True
            body.append('<h2 id="references">References</h2>')
        else:
            body.append('<h2 id="%s">%s</h2>' % (slug(t), esc(t)))
    elif in_refs:
        refs.append("<li>" + inline(b["runs"]) + "</li>")
    elif m and b["runs"][0]["b"]:
        kind, n = m.group(1), int(m.group(2))
        nxt, notes = blocks[i + 1], blocks[i + 2]
        assert text_of(notes).startswith("Notes:"), (i, text_of(notes)[:30])
        cap = t[len(m.group(0)):].strip()
        if kind == "Table":
            assert nxt["style"] == "Table"
            inner = table_html(nxt)
        else:
            assert nxt.get("pics") == 1
            inner = '<div class="fig__plot">%s</div>' % FIGS[n]
        body.append('<figure class="fig" id="%s-%d"><p class="fig__cap"><b>%s %d</b>%s</p>%s<p class="fig__notes">%s</p></figure>'
                    % (kind.lower(), n, kind, n, esc(cap), inner, inline(notes["runs"])))
        seen.append(m.group(0))
        i += 2
    else:
        assert not b.get("pics") and t, (i, t[:40])
        body.append("<p>" + inline(b["runs"]) + "</p>")
    i += 1
assert seen == ["Table 1", "Figure 1", "Figure 2"] and len(refs) == 15, (seen, len(refs))
body.append('<ul class="refs">' + "".join(refs) + "</ul>")

# ---------------------------------------------------------------- the page, from the template article
tpl = io.open(SITE + "blog/" + TEMPLATE + ".html", encoding="utf-8").read()
old = {
    "title": re.search(r'<h1 class="post__title">([^<]*)</h1>', tpl).group(1),
    "desc": re.search(r'<meta name="description" content="([^"]*)">', tpl).group(1),
    "keys": re.search(r'<meta name="keywords" content="([^"]*)">', tpl).group(1),
    "date": re.search(r'<meta property="article:published_time" content="([^"]*)">', tpl).group(1),
}
desc = re.match(r"(.*?\.) ", text_of(blocks[2])).group(1)              # the lead's first sentence
keys = ", ".join(k if k[0].isdigit() else k[0].lower() + k[1:] for k in KEYWORDS)
head = tpl[:tpl.index("<body>")]
for o, new in ((old["title"], esc(title)), (old["desc"], att(desc)), (old["keys"], att(keys)), (TEMPLATE, SLUG), (old["date"], DATE)):
    assert head.count(o) >= 2, (o[:40], head.count(o))
    head = head.replace(o, new)
rest = tpl[tpl.index("<body>"):]
a = rest.index('<h1 class="post__title">')
b = rest.index('      <!-- like, share and "How to cite this article": filled in by blog.js -->')
article = ('<h1 class="post__title">%s</h1>\n'
           '        <p class="post__by"><b>Daniel Rabetti</b> · <time datetime="%s">%s</time></p>\n'
           '        <div data-post-bar></div>\n'
           '        <p class="post__lead">%s</p>\n'
           '      </header>\n\n'
           '      <div class="post__body">\n%s\n      </div>\n\n') % (esc(title), DATE, DATE_TEXT, lead, "\n".join("        " + x for x in body))
page = head + rest[:a] + article + rest[b:]
assert TEMPLATE not in page and old["title"] not in page and old["date"] not in page
io.open(SITE + "blog/" + SLUG + ".html", "w", encoding="utf-8", newline="\n").write(page)
print("written", SLUG + ".html", len(page), "chars |", len(body), "body blocks |", len(refs), "references")
print("description:", desc)
