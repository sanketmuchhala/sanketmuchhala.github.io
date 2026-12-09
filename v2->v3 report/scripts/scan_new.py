import json, sys, pathlib
sys.path.insert(0, sys.argv[1]); from extract import extract
S, OUT = sys.argv[1], pathlib.Path(sys.argv[2]); HOST = "https://sanketmuchhala.com"
urls = set(l.strip() for l in open(f"{S}/new-urls.txt") if l.strip())
pages = {}
for f in sorted(OUT.rglob("*.html")):
    rel = "/" + str(f.relative_to(OUT))
    if rel.startswith("/_next/") or rel in ("/404.html", "/_not-found/index.html"): continue
    route = rel[: -len("index.html")] if rel.endswith("index.html") else rel
    d = extract(f.read_text("utf-8", "replace"))
    d.update(status=200, in_sitemap=(HOST + route) in urls)
    pages[HOST + route] = d
json.dump(pages, open(f"{S}/new.json", "w"), indent=1)
for u, d in pages.items(): print(d["words"], u, "| refresh:" , d.get("og") and "", (d["text"][:0]))
