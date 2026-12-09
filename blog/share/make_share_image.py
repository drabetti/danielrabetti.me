"""Draw the 1200 x 630 picture that LinkedIn, X and Facebook show when an article is shared.

usage: python make_share_image.py <out.png> "<title>" "<date line>"
e.g.   python make_share_image.py is-it-really-the-end-of-bitcoin.png "Is it really the end of Bitcoin?" "6 DECEMBER 2026"
The fonts are the ones Windows ships (Georgia and Consolas).
"""
import sys

from PIL import Image, ImageDraw, ImageFont

OUT, TITLE, DATELINE = sys.argv[1], sys.argv[2], sys.argv[3]
BLOG = "Ledger Lines"      # the blog's name, printed beside the author's
W, H = 1200, 630
BG, TEXT, MUTED, ACCENT = (10, 12, 16), (236, 231, 220), (163, 159, 149), (240, 179, 84)
FONTS = "C:/Windows/Fonts/"
serif = lambda s: ImageFont.truetype(FONTS + "georgia.ttf", s)
mono = lambda s: ImageFont.truetype(FONTS + "consola.ttf", s)

im = Image.new("RGB", (W, H), BG)
d = ImageDraw.Draw(im)

# a soft amber light in the corner and faint graph-paper dots, as on the site
glow = Image.new("RGB", (W, H), BG)
gd = ImageDraw.Draw(glow)
for r in range(520, 0, -8):
    k = (1 - r / 520) ** 2 * 0.2
    gd.ellipse([W - 220 - r, -120 - r, W - 220 + r, -120 + r], fill=tuple(int(BG[i] + (ACCENT[i] - BG[i]) * k) for i in range(3)))
im = glow
d = ImageDraw.Draw(im)
for y in range(30, H, 30):
    for x in range(30, W, 30):
        d.point((x, y), fill=(40, 42, 46))

# the site's mark
x0, y0 = 84, 78
d.rounded_rectangle([x0, y0, x0 + 20, y0 + 20], 4, fill=ACCENT)
d.rounded_rectangle([x0 + 32, y0 + 32, x0 + 52, y0 + 52], 4, outline=ACCENT, width=3)
d.line([x0 + 20, y0 + 20, x0 + 32, y0 + 32], fill=ACCENT, width=3)
d.text((x0 + 76, y0 + 8), "DANIEL RABETTI  /  " + BLOG.upper(), font=mono(26), fill=MUTED)

# the title, wrapped and sized to fit
size = 92
while size > 40:
    f = serif(size)
    lines, line = [], ""
    for word in TITLE.split():
        trial = (line + " " + word).strip()
        if d.textlength(trial, font=f) <= W - 168:
            line = trial
        else:
            lines.append(line)
            line = word
    lines.append(line)
    if len(lines) <= 3:
        break
    size -= 6
y = 250 - (len(lines) - 2) * size * 0.3
for ln in lines:
    d.text((84, y), ln, font=f, fill=TEXT)
    y += size * 1.16

d.line([84, H - 118, 84 + 120, H - 118], fill=ACCENT, width=3)
d.text((84, H - 96), DATELINE, font=mono(26), fill=MUTED)

im.save(OUT, optimize=True)
print("saved", OUT, im.size)
