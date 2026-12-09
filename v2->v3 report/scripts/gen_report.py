"""Write the v2 -> v3 SEO and content handover report from the crawl data."""
import csv, json, pathlib, re, shutil, sys

S = pathlib.Path(sys.argv[1]); OUT = pathlib.Path(sys.argv[2]); META = json.loads(sys.argv[3])
HOST = "https://sanketmuchhala.com"
L = json.load(open(S / "live.json")); N = json.load(open(S / "new.json")); C = json.load(open(S / "coverage.json"))
OTHER_REPOS = {"/claudos/", "/rtx-tracker/", "/AI-System-Design-Generator/", "/Customize-Resume/"}
path = lambda u: u[len(HOST):] or "/"

before = {path(u): d for u, d in L.items() if d.get("status") == 200 and u.endswith("/")}
before_dead = {path(u): d for u, d in L.items() if d.get("status") != 200}
after = {path(u): d for u, d in N.items()}
redirect_target = lambda d: (re.search(r"url=([^\s;]+)", d.get("refresh") or "") or [None, None])[1]

if OUT.exists(): shutil.rmtree(OUT)
for sub in ["pages/before", "pages/after", "data", "raw-html/before", "scripts"]: (OUT / sub).mkdir(parents=True)

# ---------- per-page dumps ----------
def slug(p): return p.strip("/").replace("/", "__") or "home"
def dump(p, d, side):
    h1 = [t for h, t in d["headings"] if h == "h1"]
    lines = [f"# {side} · {p}", "",
             f"- URL: {HOST}{p}",
             f"- Title ({len(d['title'])} chars): {d['title']}",
             f"- Meta description ({len(d['description'] or '')} chars): {d['description'] or '—'}",
             f"- Canonical: {d['canonical'] or '—'}",
             f"- Robots: {d['robots'] or '— (defaults to index, follow)'}",
             f"- Redirect (meta refresh): {d.get('refresh') or '—'}",
             f"- H1: {' | '.join(h1) or '— (none)'}",
             f"- Words, page content only: {d['content_words']}   (whole page incl. header/footer/menus: {d['words']})",
             f"- Structured data (JSON-LD types): {', '.join(d['jsonld_types']) or '—'}",
             f"- Open Graph: {json.dumps(d['og'], ensure_ascii=False)}",
             f"- Twitter: {json.dumps(d['twitter'], ensure_ascii=False)}",
             f"- Meta keywords: {d['keywords'] or '—'}",
             f"- Images: {len(d['images'])} ({sum(1 for i in d['images'] if not i['alt'])} without alt)",
             f"- Links on page: {len(d['links'])}",
             "", "## Headings", ""]
    lines += [f"- {h.upper()}: {t}" for h, t in d["headings"]] or ["- none"]
    lines += ["", "## Page content (text inside the page body, excluding header, nav, footer and dialogs)", "", "```text", d["content_text"] or "(empty)", "```", "",
              "## Full visible text (everything a crawler reads, including site chrome)", "", "```text", d["text"] or "(empty)", "```", ""]
    (OUT / f"pages/{side}/{slug(p)}.md").write_text("\n".join(lines))
for p, d in before.items(): dump(p, d, "before")
for p, d in after.items(): dump(p, d, "after")

# ---------- URL fate map ----------
rows = []
for p, d in sorted(before.items()):
    a = after.get(p)
    cov = C.get(HOST + p, {})
    if p in OTHER_REPOS: fate = "served by its own repository's GitHub Pages; not part of this site"
    elif a is None: fate = "404 on the new site"
    elif a.get("refresh"): fate = f"redirect stub (noindex) -> {redirect_target(a)}"
    else: fate = "kept as a real page"
    rows.append({"old_url": HOST + p, "old_title": d["title"], "old_content_words": d["content_words"],
                 "new_status": fate, "new_title": a["title"] if a else "", "new_content_words": a["content_words"] if a else 0,
                 "old_sentences": cov.get("sentences", ""), "sentences_still_on_new_site": cov.get("kept", "")})
for p in sorted(set(after) - set(before)):
    a = after[p]
    rows.append({"old_url": "", "old_title": "", "old_content_words": "", "new_status": f"new page{' (redirect stub -> ' + redirect_target(a) + ')' if a.get('refresh') else ''}",
                 "new_title": a["title"], "new_content_words": a["content_words"], "old_sentences": "", "sentences_still_on_new_site": "", "new_url": HOST + p})
with open(OUT / "url-map.csv", "w", newline="") as f:
    w = csv.DictWriter(f, fieldnames=["old_url", "old_title", "old_content_words", "new_status", "new_url", "new_title", "new_content_words", "old_sentences", "sentences_still_on_new_site"])
    w.writeheader()
    for r in rows: r.setdefault("new_url", r["old_url"] if r["old_url"] and "404" not in r["new_status"] else r.get("new_url", "")); w.writerow(r)

# ---------- lost text, sentence by sentence ----------
lt = ["# Text from the old site that is not on the new site", "",
      f"Before: `main` @ `{META['main_short']}` (live site). After: `kimi/work` @ `{META['new_short']}` (production build).", "",
      "A sentence counts as kept when the same words, ignoring case and punctuation, appear anywhere in the new site's built HTML.",
      "Sentences under four words are skipped. Pages served by other repositories are listed but unaffected by the switch.", ""]
for u, r in sorted(C.items(), key=lambda x: path(x[0])):
    p = path(u)
    lt += [f"## {p}  ({r['kept']}/{r['sentences']} sentences kept)" + ("  · other repository, unaffected" if p in OTHER_REPOS else ""), ""]
    missing_terms = [w for w, c, ok in r["top_terms"] if not ok]
    lt += [f"Top terms on the old page: {', '.join(f'{w} ({c})' for w, c, _ in r['top_terms'])}", "",
           f"Of those, missing from the whole new site: {', '.join(missing_terms) or 'none'}", ""]
    if r["lost_sentences"]:
        lt += ["Lost sentences:", ""] + [f"- {s}" for s in r["lost_sentences"]] + [""]
(OUT / "lost-text.md").write_text("\n".join(lt))

# ---------- data + raw html + scripts ----------
for name, src in [("before.json", "live.json"), ("after.json", "new.json"), ("coverage.json", "coverage.json"),
                  ("sitemap-before.xml", "live-sitemap.xml"), ("sitemap-after.xml", "new-sitemap.xml")]:
    shutil.copy(S / src, OUT / "data" / name)
for f in (S / "live-html").glob("*.html"): shutil.copy(f, OUT / "raw-html/before" / f.name)
(OUT / "data/robots-before.txt").write_text(META["robots_before"]); (OUT / "data/robots-after.txt").write_text(META["robots_after"])
for s in ["extract.py", "crawl_live.py", "scan_new.py", "coverage.py", "gen_report.py"]: shutil.copy(S / s, OUT / "scripts" / s)

# ---------- numbers for the README ----------
own_before = {p: d for p, d in before.items() if p not in OTHER_REPOS}
real_after = {p: d for p, d in after.items() if not d.get("refresh") and p != "/404/"}
stubs_after = {p: d for p, d in after.items() if d.get("refresh")}
wb = sum(d["content_words"] for d in own_before.values()); wa = sum(d["content_words"] for d in real_after.values())
cov_own = [r for u, r in C.items() if path(u) not in OTHER_REPOS]
sk = sum(r["kept"] for r in cov_own); st = sum(r["sentences"] for r in cov_own)
proj_before = {p: d for p, d in own_before.items() if p.startswith("/projects/") and p != "/projects/"}
M = dict(own=len(own_before), real_after=len(real_after), stubs=len(stubs_after), wb=wb, wa=wa, sk=sk, st=st,
         proj=len(proj_before), proj_words=sum(d["content_words"] for d in proj_before.values()),
         sm_before=len(open(S / "live-sitemap.xml").read().split("<loc>")) - 1, sm_after=len(open(S / "new-sitemap.xml").read().split("<loc>")) - 1)
json.dump(M, open(S / "metrics.json", "w"))

def tbl(head, body): return "\n".join(["| " + " | ".join(head) + " |", "|" + "---|" * len(head)] + ["| " + " | ".join(str(c).replace("|", r"\|") for c in r) + " |" for r in body])
pairs = [("/", "/"), ("/projects/", "/projects/"), ("/skill-map/", "/skill-map/"), ("/blogs/", "/writing/"),
         ("/blogs/ai-vs-human-brain/", "/blogs/ai-vs-human-brain/"), ("/resume/", "/resume/")]
def h1(d): return " / ".join(t for h, t in d["headings"] if h == "h1") or "**none**"
core = [[f"`{o}` → `{n}`", before[o]["content_words"], after[n]["content_words"], before[o]["title"], after[n]["title"], h1(before[o]), h1(after[n]),
         ", ".join(before[o]["jsonld_types"]) or "—", ", ".join(after[n]["jsonld_types"]) or "—"] for o, n in pairs]
proj_rows = [[f"`{p}`", d["title"].split(" - ")[0], d["content_words"], f"{C[HOST + p]['kept']}/{C[HOST + p]['sentences']}", f"`{redirect_target(after[p])}`" if p in after else "404"]
             for p, d in sorted(proj_before.items())]
new_rows = [[f"`{p}`", d["title"], d["content_words"], h1(d), (d["description"] or "")[:90]] for p, d in sorted(real_after.items())]

readme = (OUT / "README.md")
readme.write_text(META["readme"].format(
    **META, **M,
    core_table=tbl(["Page (old → new)", "Content words before", "after", "Title before", "Title after", "H1 before", "H1 after", "Schema before", "Schema after"], core),
    project_table=tbl(["Old URL", "Project", "Content words", "Sentences still on new site", "Now goes to"], proj_rows),
    new_table=tbl(["New page", "Title", "Content words", "H1", "Description"], new_rows),
    pct_words=f"{wa / wb:.0%}", pct_sent=f"{sk / st:.1%}",
))
print(json.dumps(M))
