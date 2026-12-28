"""Write the visible text and attribute values of every HTML/XML/SVG/TXT/JSON file under <src> to <dst>, one
text run per line (script bodies dropped: Next's inline flight data repeats the visible text). Usage: extract-text.py <src> <dst>"""
import html.parser, pathlib, sys

class P(html.parser.HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True); self.out = []; self.skip = 0
    def handle_starttag(self, tag, attrs):
        if tag == "script": self.skip += 1
        self.out += [v for _, v in attrs if v]
    def handle_endtag(self, tag):
        if tag == "script" and self.skip: self.skip -= 1
    def handle_data(self, d):
        if not self.skip and d.strip(): self.out.append(d.strip())

src, dst = map(pathlib.Path, sys.argv[1:3])
n = 0
for f in src.rglob("*"):
    if not f.is_file() or "_next/static" in f.relative_to(src).as_posix(): continue
    t = dst / f.relative_to(src); t.parent.mkdir(parents=True, exist_ok=True)
    if f.suffix in (".html", ".xml", ".svg"):
        p = P(); p.feed(f.read_text(encoding="utf-8", errors="replace")); t.write_text("\n".join(p.out) + "\n", encoding="utf-8")
    else:
        t.write_bytes(f.read_bytes())
    n += 1
if n == 0: sys.exit("no files")
print(f"extracted {n} files")
