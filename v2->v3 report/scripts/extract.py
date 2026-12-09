"""Shared HTML extractor: SEO head tags, headings, visible text, links, images."""
import json, re
from html.parser import HTMLParser

SKIP = {"script", "style", "noscript", "template", "svg", "head"}
CHROME = {"header", "nav", "footer", "dialog"}
VOID = {"area","base","br","col","embed","hr","img","input","link","meta","param","source","track","wbr"}

class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.title = ""; self._in_title = False
        self.meta = {}; self.links_rel = {}; self.jsonld = []; self._in_ld = False; self._ld = ""
        self.lang = None; self.headings = []; self._h = None; self._htext = ""
        self.text = []; self.skip = 0; self.a = []; self._a = None; self._atext = ""
        self.imgs = []; self.hreflang = []
        self.chrome = 0; self.main_text = []
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "html": self.lang = a.get("lang")
        if tag == "title": self._in_title = True
        if tag == "meta":
            k = a.get("name") or a.get("property") or a.get("http-equiv")
            if k and "content" in a: self.meta.setdefault(k.lower(), a["content"])
        if tag == "link" and a.get("rel"):
            rel = a["rel"].lower()
            if rel == "alternate" and a.get("hreflang"): self.hreflang.append(a.get("hreflang"))
            self.links_rel.setdefault(rel, a.get("href"))
        if tag == "script" and (a.get("type") or "").lower() == "application/ld+json": self._in_ld = True; self._ld = ""
        if tag in SKIP and tag not in VOID: self.skip += 1
        if tag in CHROME: self.chrome += 1
        if re.fullmatch(r"h[1-6]", tag): self._h = tag; self._htext = ""
        if tag == "a": self._a = a.get("href"); self._atext = ""
        if tag == "img": self.imgs.append({"src": a.get("src"), "alt": a.get("alt")})
        if tag in ("p","div","li","br","section","article","h1","h2","h3","h4","h5","h6","tr","dt","dd"): self.text.append("\n"); self.main_text.append("\n")
    def handle_endtag(self, tag):
        if tag == "title": self._in_title = False
        if tag == "script" and self._in_ld:
            self._in_ld = False
            try: self.jsonld.append(json.loads(self._ld))
            except Exception: self.jsonld.append({"_unparsed": self._ld[:200]})
        if tag in SKIP and tag not in VOID: self.skip = max(0, self.skip - 1)
        if tag in CHROME: self.chrome = max(0, self.chrome - 1)
        if self._h == tag: self.headings.append((tag, " ".join(self._htext.split()))); self._h = None
        if tag == "a" and self._a is not None: self.a.append((self._a, " ".join(self._atext.split()))); self._a = None
    def handle_data(self, d):
        if self._in_title: self.title += d
        if self._in_ld: self._ld += d; return
        if self.skip: return
        self.text.append(d)
        if not self.chrome: self.main_text.append(d)
        if self._h: self._htext += d
        if self._a is not None: self._atext += d

def ld_types(objs):
    out = []
    def walk(o):
        if isinstance(o, dict):
            t = o.get("@type")
            if t: out.extend(t if isinstance(t, list) else [t])
            for v in o.values(): walk(v)
        elif isinstance(o, list):
            for v in o: walk(v)
    walk(objs); return sorted(set(map(str, out)))

def extract(html):
    p = Page(); p.feed(html)
    def clean(parts):
        t = re.sub(r"[ \t\r\f\v]+", " ", "".join(parts))
        return "\n".join(l.strip() for l in t.split("\n") if l.strip())
    text = clean(p.text); main = clean(p.main_text)
    count = lambda t: len(re.findall(r"[A-Za-z0-9][A-Za-z0-9'’.+#-]*", t))
    return {
        "lang": p.lang, "title": " ".join(p.title.split()), "description": p.meta.get("description"),
        "robots": p.meta.get("robots"), "canonical": p.links_rel.get("canonical"),
        "og": {k: v for k, v in p.meta.items() if k.startswith("og:")},
        "twitter": {k: v for k, v in p.meta.items() if k.startswith("twitter:")},
        "keywords": p.meta.get("keywords"), "author": p.meta.get("author"),
        "jsonld_types": ld_types(p.jsonld), "hreflang": p.hreflang,
        "headings": p.headings, "words": count(text), "content_words": count(main),
        "text": text, "content_text": main, "refresh": p.meta.get("refresh"), "links": p.a, "images": p.imgs, "bytes": len(html.encode()),
    }
