"""Build blog/should-stock-markets-ever-close.html from the Claude Doc export (blocks.json) and the
doc's three chart widgets. The text is taken as it is; the figures are redrawn as inline SVG from
the widgets' own data and layout. The first article's page is the template for everything else.

usage: python build_trading_hours.py <blocks.json> <site folder>
"""
import io, json, re, sys
from decimal import Decimal, ROUND_HALF_UP

BLOCKS, SITE = sys.argv[1], sys.argv[2].rstrip("/") + "/"
SLUG = "should-stock-markets-ever-close"
OLD_SLUG = "is-it-really-the-end-of-bitcoin"
DATE, DATE_TEXT = "2026-12-08", "8 December 2026"      # moved from 10 December at the author's request
KEYWORDS = ["24-hour trading", "Market design", "Tokenised stocks", "Earnings announcements", "Retail investors", "Liquidity"]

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
n1 = lambda v: ("%.1f" % v).rstrip("0").rstrip(".")          # a coordinate
T1, T2 = 'class="c-t1"', 'class="c-t2"'


def text(x, y, s, cls=T1, size=None, weight=None, anchor=None):
    return '<text x="%s" y="%s" %s%s%s%s>%s</text>' % (
        n1(x), n1(y), cls, ' font-size="%s"' % size if size else "", ' font-weight="%s"' % weight if weight else "",
        ' text-anchor="%s"' % anchor if anchor else "", esc(s))


def rect(x, y, w, h, cls, tip, opacity=None):
    return '<rect x="%s" y="%s" width="%s" height="%s" rx="2" class="%s"%s><title>%s</title></rect>' % (
        n1(x), n1(y), n1(w), n1(h), cls, ' fill-opacity="%s"' % opacity if opacity else "", esc(tip))


def svg(w, h, label, body):
    return '<svg viewBox="0 0 %d %d" role="img" aria-label="%s" font-size="12">%s</svg>' % (w, h, att(label), body)


def legend(items):
    out, xs = "", [0, 190]
    for x, (cls, label) in zip(xs, items):
        out += '<rect x="%d" y="54" width="12" height="12" rx="2" class="%s"/>' % (x, cls) + text(x + 18, 64, label)
    return out


def figure1():
    lines = [("a", 0, "Exchanges, regular hours", "9:30 to 16:00"), ("a", 1, "Exchanges, pre- and post-market", "4:00 to 9:30 and 16:00 to 20:00"),
             ("a", 2, "Exchanges, overnight session", "21:00 to 4:00, since 6 December 2026"), ("a", 3, "Overnight trading systems", "20:00 to 4:00, since 2021"),
             ("a", 4, "Tokenised stocks", "all hours, since June 2025"), ("b", 0, "Exchanges, all sessions", "closed until Sunday 21:00"),
             ("b", 1, "Overnight trading systems", "closed until Sunday 20:00"), ("b", 2, "Tokenised stocks", "all hours")]
    bars = [("a", 0, 9.5, 16, "base", "", "Exchanges, regular hours: 9:30 to 16:00"), ("a", 1, 4, 9.5, "soft", "", "Exchanges, pre-market: 4:00 to 9:30"),
            ("a", 1, 16, 20, "soft", "", "Exchanges, post-market: 16:00 to 20:00"), ("a", 2, 0, 4, "new", "", "Exchanges, overnight session: midnight to 4:00"),
            ("a", 2, 21, 24, "new", "", "Exchanges, overnight session: 21:00 to midnight"), ("a", 3, 0, 4, "soft", "", "Overnight trading systems: midnight to 4:00"),
            ("a", 3, 20, 24, "soft", "", "Overnight trading systems: 20:00 to midnight"), ("a", 4, 0, 24, "tok", "", "Tokenised stocks: all hours"),
            ("b", 0, 21, 24, "new", "Sunday only", "Exchanges, overnight session: from Sunday 21:00"),
            ("b", 1, 20, 24, "soft", "Sunday only", "Overnight trading systems: from Sunday 20:00"), ("b", 2, 0, 24, "tok", "", "Tokenised stocks: all hours")]
    left, k, ya, yb, step = 250, 20.4, 96, 330, 34
    x = lambda h: left + h * k
    yc = lambda panel, line: (ya if panel == "a" else yb) + line * step
    fill = {"new": "f-blue", "tok": "f-amber", "base": "f-grey", "soft": "f-grey"}
    title = "US exchanges now trade through weekday nights; only tokenised stocks trade at weekends"
    o = text(0, 18, title, size=15, weight=600) + text(0, 38, "Trading hours for US stocks by type of venue, US Eastern Time", T2)
    o += text(0, 68, "a) Monday to Friday", weight=600) + text(0, 302, "b) Saturday and Sunday", weight=600)
    for h in (0, 4, 8, 12, 16, 20, 24):
        o += '<line x1="%s" x2="%s" y1="%s" y2="%s" class="s-grid"/>' % (n1(x(h)), n1(x(h)), n1(ya - 18), n1(ya + 4 * step + 16))
        o += '<line x1="%s" x2="%s" y1="%s" y2="%s" class="s-grid"/>' % (n1(x(h)), n1(x(h)), n1(yb - 18), n1(yb + 2 * step + 16))
        o += text(x(h), ya + 4 * step + 34, "%d:00" % h, T2, anchor="middle") + text(x(h), yb + 2 * step + 34, "%d:00" % h, T2, anchor="middle")
    for panel, line, label, hours in lines:
        o += text(0, yc(panel, line) - 1, label, weight=600) + text(0, yc(panel, line) + 13, hours, T2, size=11)
    for panel, line, s, e, tone, note, tip in bars:
        o += rect(x(s), yc(panel, line) - 9, (e - s) * k, 18, fill[tone], tip, ".55" if tone == "soft" else None)
        if note:
            o += text(x(s) - 6, yc(panel, line) + 4, note, T2, size=11, anchor="end")
    o += text(x(12), 458, "Hour of day, US Eastern Time", T2, anchor="middle")
    return svg(760, 466, "US exchanges now trade through weekday nights, and only tokenised stocks trade at weekends", o)


def figure2():
    rows = [("Pre-market", "4:00 to 9:30", 37.4, 2.5), ("Regular hours", "9:30 to 16:00", 3.6, 89.5), ("Post-market", "16:00 to 20:00", 51.5, 7.1),
            ("Overnight", "20:00 to 4:00", 6.8, 0.8), ("Weekends", "and holidays for volume", 0.6, 0.1)]
    left, k, y0, step = 190, 5.6, 104, 48
    o = text(0, 18, "a) 96% of earnings news arrives outside regular hours, when one-tenth of trading occurs", size=15, weight=600)
    o += text(0, 38, "Share of quarterly earnings announcements and of dollar trading volume in US stocks by session, %", T2)
    o += legend([("f-blue", "Earnings announcements"), ("f-grey", "Dollar trading volume")])
    o += '<line x1="%d" x2="%d" y1="%d" y2="%d" class="s-axis"/>' % (left, left, y0 - 20, y0 + 4 * step + 24)
    for i, (s, hrs, news, vol) in enumerate(rows):
        y = y0 + i * step
        o += text(0, y + 2, s, size=13, weight=600) + text(0, y + 17, hrs, T2, size=11)
        o += rect(left, y - 13, max(news * k, 1), 14, "f-blue", "%s: %.1f%% of earnings announcements" % (s, news)) + text(left + news * k + 6, y - 2, "%.1f%%" % news)
        o += rect(left, y + 4, max(vol * k, 1), 14, "f-grey", "%s: %.1f%% of dollar trading volume" % (s, vol)) + text(left + vol * k + 6, y + 15, "%.1f%%" % vol, T2)
    a = svg(760, 326, "96% of earnings news arrives outside regular hours, when one-tenth of trading occurs", o)

    rows = [("Foreign accounts", 10, 37), ("Proprietary trading firms", 18, 29), ("Market makers", 23, 19), ("Individuals", 19, 9), ("Institutions", 30, 7)]
    left, k, y0, step = 190, 11, 104, 46
    o = text(0, 18, "b) Foreign accounts and trading firms supply most overnight volume", size=15, weight=600)
    o += text(0, 38, "Share of share volume in US stocks by type of account, second quarter of 2026, %", T2)
    o += legend([("f-amber", "Overnight, 20:00 to 4:00"), ("f-grey", "Regular hours, 9:30 to 16:00")])
    o += '<line x1="%d" x2="%d" y1="%d" y2="%d" class="s-axis"/>' % (left, left, y0 - 20, y0 + 4 * step + 24)
    for i, (t, reg, on) in enumerate(rows):
        y = y0 + i * step
        o += text(0, y + 6, t, size=13, weight=600)
        o += rect(left, y - 13, on * k, 14, "f-amber", "%s: %d%% of overnight share volume" % (t, on)) + text(left + on * k + 6, y - 2, "%d%%" % on)
        o += rect(left, y + 4, reg * k, 14, "f-grey", "%s: %d%% of regular-hours share volume" % (t, reg)) + text(left + reg * k + 6, y + 15, "%d%%" % reg, T2)
    return a + svg(760, 316, "Foreign accounts and trading firms supply most overnight volume", o)


def figure3():
    rows = [("Programmatic accounts", 0, 42.5), ("Arbitrageurs", 0, 20.0), ("Market makers", 0, 19.2), ("Retail-type, non-US platforms", 1, -85.5),
            ("All retail-type accounts", 1, -114.8), ("Retail-type, smartphone wallets", 1, -167.9), ("Retail-type, US platforms", 1, -187.9)]
    whole = lambda v: str(Decimal(str(abs(v))).quantize(Decimal("1"), rounding=ROUND_HALF_UP))     # as the doc's chart rounds
    lab = lambda v: ("+" if v > 0 else "−") + whole(v)
    zero, k, y0, step = 580, 1.5, 108, 30
    o = text(0, 18, "a) After earnings news, automated accounts gain and every retail group loses", size=15, weight=600)
    o += text(0, 38, "Mean return on the amount traded, from the announcement to the next open, basis points before fees", T2)
    o += legend([("f-blue", "Retail-type accounts"), ("f-grey", "Automated and professional accounts")])
    o += '<line x1="%d" x2="%d" y1="%d" y2="%d" class="s-axis"/>' % (zero, zero, y0 - 18, y0 + 6 * step + 16) + text(zero, y0 - 24, "0", T2, anchor="middle")
    for i, (g, retail, ret) in enumerate(rows):
        y = y0 + i * step
        o += text(0, y + 5, g, size=13, weight=600)
        o += rect(zero + ret * k if ret < 0 else zero, y - 8, abs(ret) * k, 16, "f-blue" if retail else "f-grey", "%s: %s basis points" % (g, lab(ret)))
        o += text(zero + ret * k - 6 if ret < 0 else zero + ret * k + 6, y + 4, lab(ret), anchor="end" if ret < 0 else "start")
    a = svg(760, 318, "After earnings news, automated accounts gain and every retail group loses", o)

    rows = [("Post-market, night of the release", 93.5), ("Overnight", 20.3), ("Pre-market, before the open", 2.2), ("First regular session", 3.4)]
    left, k, y0, step = 250, 4.5, 76, 34
    money = lambda v: "$" + format(int(round(v * 1000)), ",")
    o = text(0, 18, "b) Retail losses fall in the hours after the news", size=15, weight=600)
    o += text(0, 38, "Dollar losses of retail-type accounts by the session in which they trade after an earnings release", T2)
    o += '<line x1="%d" x2="%d" y1="%d" y2="%d" class="s-axis"/>' % (left, left, y0 - 18, y0 + 3 * step + 18)
    for i, (s, v) in enumerate(rows):
        y = y0 + i * step
        o += text(0, y + 5, s, size=13, weight=600) + rect(left, y - 8, v * k, 16, "f-blue", "%s: loss of %s" % (s, money(v))) + text(left + v * k + 6, y + 4, money(v))
    return a + svg(760, 204, "Retail losses fall in the hours after the news", o)


FIGS = {1: figure1(), 2: figure2(), 3: figure3()}

# ---------------------------------------------------------------- the text
title = text_of(blocks[0]).strip()
assert blocks[0]["style"] == "Heading 1" and title == "Should stock markets ever close?", title
assert text_of(blocks[1]).startswith("Dec 10, 2026"), text_of(blocks[1])
lead = inline(blocks[2]["runs"], drop_italic=True)
assert all(r["i"] for r in blocks[2]["runs"])

body, refs, i, in_refs, nfig = [], [], 3, False, 0
while i < len(blocks):
    b = blocks[i]
    t = text_of(b).strip()
    if b["style"].startswith("Heading"):
        if t == "References":
            in_refs = True
            body.append('<h2 id="references">References</h2>')
        else:
            body.append('<h2 id="%s">%s</h2>' % (slug(t), esc(t)))
    elif in_refs:
        refs.append("<li>" + inline(b["runs"]) + "</li>")
    elif re.match(r"Figure \d", t) and b["runs"][0]["b"]:
        nfig += 1
        n = int(re.match(r"Figure (\d)", t).group(1))
        assert n == nfig and blocks[i + 1]["pics"] == 1 and text_of(blocks[i + 2]).startswith("Notes:"), (n, i)
        cap = t[len("Figure %d" % n):].strip()
        body.append('<figure class="fig" id="figure-%d"><p class="fig__cap"><b>Figure %d</b>%s</p><div class="fig__plot">%s</div>'
                    '<p class="fig__notes">%s</p></figure>' % (n, n, esc(cap), FIGS[n], inline(blocks[i + 2]["runs"])))
        i += 2
    else:
        assert not b["pics"] and t, (i, t[:40])
        body.append("<p>" + inline(b["runs"]) + "</p>")
    i += 1
assert nfig == 3 and len(refs) == 20, (nfig, len(refs))
body.append('<ul class="refs">' + "".join(refs) + "</ul>")

# ---------------------------------------------------------------- the page, from the first article's
tpl = io.open(SITE + "blog/" + OLD_SLUG + ".html", encoding="utf-8").read()
old_title = "Is it really the end of Bitcoin?"
old_desc = re.search(r'<meta name="description" content="([^"]*)">', tpl).group(1)
old_keys = re.search(r'<meta name="keywords" content="([^"]*)">', tpl).group(1)
desc = re.match(r"(.*?\.) ", text_of(blocks[2])).group(1)             # the lead's first sentence
keys = ", ".join(k if k[0].isdigit() else k[0].lower() + k[1:] for k in KEYWORDS)

head_end = tpl.index("<body>")
head = tpl[:head_end]
for old, new, n in ((old_title, esc(title), 3), (old_desc, att(desc), 2), (old_keys, att(keys), 2), (OLD_SLUG, SLUG, 4), ("2026-12-06", DATE, 2)):
    assert head.count(old) == n, (old[:40], head.count(old))
    head = head.replace(old, new)
rest = tpl[head_end:]
a = rest.index('<h1 class="post__title">')
b = rest.index('      <!-- like, share and "How to cite this article": filled in by blog.js -->')
article = ('<h1 class="post__title">%s</h1>\n'
           '        <p class="post__by"><b>Daniel Rabetti</b> · <time datetime="%s">%s</time></p>\n'
           '        <div data-post-bar></div>\n'
           '        <p class="post__lead">%s</p>\n'
           '      </header>\n\n'
           '      <div class="post__body">\n%s\n      </div>\n\n') % (esc(title), DATE, DATE_TEXT, lead, "\n".join("        " + x for x in body))
page = head + rest[:a] + article + rest[b:]
assert OLD_SLUG not in page and old_title not in page and "2026-12-06" not in page and "Bitcoin" not in page.replace("bitcoin", "")
io.open(SITE + "blog/" + SLUG + ".html", "w", encoding="utf-8", newline="\n").write(page)
print("written", SLUG + ".html", len(page), "chars |", len(body), "body blocks |", len(refs), "references")
print("description:", desc)
print("keywords:", keys)
