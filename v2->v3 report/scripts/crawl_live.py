import json, sys, time, urllib.request, urllib.parse, re
sys.path.insert(0, sys.argv[1]); from extract import extract
S = sys.argv[1]; HOST = "https://sanketmuchhala.com"
seeds = [l.strip() for l in open(f"{S}/live-urls.txt") if l.strip()]
extra = ["/projects/", "/blogs/", "/resume/", "/skill-map/", "/photography/", "/projects.html", "/blogs.html",
         "/software-engineering-projects.html", "/apple-watch-skills.html", "/claudos/", "/rtx-tracker/"]
queue = seeds + [HOST + e for e in extra]; seen = set(); pages = {}
def norm(u):
    u = urllib.parse.urljoin(HOST + "/", u).split("#")[0].split("?")[0]
    return u if u.startswith(HOST) else None
while queue and len(pages) < 150:
    url = queue.pop(0)
    if url in seen: continue
    seen.add(url)
    if re.search(r"\.(pdf|png|jpe?g|gif|svg|webp|ico|css|js|xml|txt|json|zip|mp4)$", url, re.I): continue
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (site-audit)"})
        with urllib.request.urlopen(req, timeout=30) as r:
            final = r.geturl(); ctype = r.headers.get("content-type", ""); body = r.read().decode("utf-8", "replace"); status = r.status
    except urllib.error.HTTPError as e:
        pages[url] = {"status": e.code}; time.sleep(1); continue
    except Exception as e:
        pages[url] = {"status": "error", "error": str(e)[:120]}; time.sleep(1); continue
    if "html" not in ctype: time.sleep(1); continue
    import hashlib, os
    os.makedirs(f"{S}/live-html", exist_ok=True)
    slug = urllib.parse.urlparse(url).path.strip("/").replace("/", "__") or "index"
    open(f"{S}/live-html/{slug}.html", "w").write(body)
    d = extract(body); d.update(status=status, final_url=final, in_sitemap=url in seeds)
    pages[url] = d
    for href, _ in d["links"]:
        n = norm(href or "")
        if n and n not in seen: queue.append(n)
    print(len(pages), status, url, d["words"], flush=True)
    time.sleep(1)
json.dump(pages, open(f"{S}/live.json", "w"), indent=1)
print("done", len(pages))
