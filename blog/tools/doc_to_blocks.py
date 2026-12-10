"""Decode a Claude Doc docx export and write its paragraphs, with their formatting, as JSON.

usage: python doc_to_blocks.py <export result .txt> <out dir>
Each block: {"style": paragraph style name, "runs": [{"t": text, "b": bold, "i": italic, "href": link or ""}]}
"""
import base64, io, json, os, sys

from docx import Document
from docx.oxml.ns import qn

SRC, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
raw = open(SRC, encoding="utf-8").read()
j = json.loads(raw)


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


data = base64.b64decode(find(j))
open(os.path.join(OUT, "export.docx"), "wb").write(data)
doc = Document(io.BytesIO(data))
rels = doc.part.rels
blocks = []


def run_of(r, href=""):
    t = "".join((n.text or "") if n.tag == qn("w:t") else ("\t" if n.tag == qn("w:tab") else "") for n in r)
    rpr = r.find(qn("w:rPr"))
    on = lambda tag: rpr is not None and rpr.find(qn(tag)) is not None and rpr.find(qn(tag)).get(qn("w:val")) not in ("0", "false")
    return {"t": t, "b": on("w:b"), "i": on("w:i"), "href": href}


for p in doc.paragraphs:
    runs = []
    for child in p._p:
        if child.tag == qn("w:r"):
            runs.append(run_of(child))
        elif child.tag == qn("w:hyperlink"):
            rid = child.get(qn("r:id"))
            href = rels[rid].target_ref if rid in rels else ""
            for r in child.findall(qn("w:r")):
                runs.append(run_of(r, href))
    pics = len(p._p.findall(".//" + qn("w:drawing")))
    blocks.append({"style": p.style.name, "runs": [r for r in runs if r["t"]], "pics": pics})

json.dump(blocks, open(os.path.join(OUT, "blocks.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("paragraphs:", len(blocks), "| tables:", len(doc.tables))
for i, b in enumerate(blocks):
    text = "".join(r["t"] for r in b["runs"])
    marks = "".join(("B" if any(r["b"] for r in b["runs"]) else "") + ("I" if any(r["i"] for r in b["runs"]) else "") + ("L" if any(r["href"] for r in b["runs"]) else ""))
    print("%2d %-12s %-3s pics=%d %4d | %s" % (i, b["style"][:12], marks, b["pics"], len(text), text[:76]))
