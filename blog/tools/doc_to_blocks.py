"""Decode a Claude Doc docx export and write its paragraphs and tables, in document order, as JSON.

usage: python doc_to_blocks.py <export result .txt> <out dir>
The export result is the file the docs connector's `export` (format docx) saves when its answer is too
large to show; the Word file is base64 inside it.
Each paragraph: {"style": style name, "runs": [{"t": text, "b": bold, "i": italic, "href": link or ""}], "pics": n}
Each table:     {"style": "Table", "rows": [[cell, ...], ...]}, where a cell is a list of runs as above.
"""
import base64, io, json, os, sys

from docx import Document
from docx.oxml.ns import qn

SRC, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)


def find(o):
    if isinstance(o, dict):
        if "bytes_b64" in o:
            return o["bytes_b64"]
        for v in o.values():
            r = find(v)
            if r:
                return r
    if isinstance(o, list):
        for v in o:
            r = find(v)
            if r:
                return r
    if isinstance(o, str) and o.lstrip().startswith("{"):
        try:
            return find(json.loads(o))
        except Exception:
            return None
    return None


data = base64.b64decode(find(json.loads(open(SRC, encoding="utf-8").read())))
open(os.path.join(OUT, "export.docx"), "wb").write(data)
doc = Document(io.BytesIO(data))
rels = doc.part.rels
styles = {s.style_id: s.name for s in doc.styles}


def run_of(r, href=""):
    t = "".join((n.text or "") if n.tag == qn("w:t") else ("\t" if n.tag == qn("w:tab") else "") for n in r)
    rpr = r.find(qn("w:rPr"))
    on = lambda tag: rpr is not None and rpr.find(qn(tag)) is not None and rpr.find(qn(tag)).get(qn("w:val")) not in ("0", "false")
    return {"t": t, "b": on("w:b"), "i": on("w:i"), "href": href}


def runs_of(p):
    runs = []
    for child in p:
        if child.tag == qn("w:r"):
            runs.append(run_of(child))
        elif child.tag == qn("w:hyperlink"):
            rid = child.get(qn("r:id"))
            href = rels[rid].target_ref if rid in rels else ""
            for r in child.findall(qn("w:r")):
                runs.append(run_of(r, href))
    return [r for r in runs if r["t"]]


def style_of(p):
    ppr = p.find(qn("w:pPr"))
    ps = ppr.find(qn("w:pStyle")) if ppr is not None else None
    return styles.get(ps.get(qn("w:val")), ps.get(qn("w:val"))) if ps is not None else "Normal"


blocks = []
for el in doc.element.body:
    if el.tag == qn("w:p"):
        blocks.append({"style": style_of(el), "runs": runs_of(el), "pics": len(el.findall(".//" + qn("w:drawing")))})
    elif el.tag == qn("w:tbl"):
        rows = []
        for tr in el.findall(qn("w:tr")):
            cells = []
            for tc in tr.findall(qn("w:tc")):
                runs = []
                for p in tc.findall(qn("w:p")):
                    if runs:
                        runs.append({"t": " ", "b": False, "i": False, "href": ""})
                    runs += runs_of(p)
                cells.append(runs)
            rows.append(cells)
        blocks.append({"style": "Table", "rows": rows})

json.dump(blocks, open(os.path.join(OUT, "blocks.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("blocks:", len(blocks), "| tables:", sum(b["style"] == "Table" for b in blocks))
for i, b in enumerate(blocks):
    if b["style"] == "Table":
        print("%2d TABLE %d rows x %d columns | %s" % (i, len(b["rows"]), len(b["rows"][0]), " | ".join("".join(r["t"] for r in c) for c in b["rows"][0])))
        continue
    text = "".join(r["t"] for r in b["runs"])
    marks = ("B" if any(r["b"] for r in b["runs"]) else "") + ("I" if any(r["i"] for r in b["runs"]) else "") + ("L" if any(r["href"] for r in b["runs"]) else "")
    print("%2d %-12s %-3s pics=%d %4d | %s" % (i, b["style"][:12], marks, b["pics"], len(text), text[:76]))
