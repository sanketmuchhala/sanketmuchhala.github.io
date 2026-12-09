import json, re, sys
S = sys.argv[1]
L = json.load(open(f"{S}/live.json")); N = json.load(open(f"{S}/new.json"))
norm = lambda t: re.sub(r"[^a-z0-9]+", " ", t.lower()).strip()
corpus = " " + " ".join(norm(d["text"]) for d in N.values()) + " "
def sentences(t):
    out = []
    for line in t.split("\n"):
        for s in re.split(r"(?<=[.!?])\s+", line):
            n = norm(s)
            if len(n.split()) >= 4: out.append((s.strip(), n))
    return out
STOP = set("the a an and or of to in for on with by is are was were be as at from that this it its your you i we our my me into using use used based can will not more than over all also has have had via per their they these those such each".split())
def terms(t):
    words = [w for w in norm(t).split() if len(w) > 2 and w not in STOP and not w.isdigit()]
    freq = {}
    for w in words: freq[w] = freq.get(w, 0) + 1
    return sorted(freq.items(), key=lambda x: -x[1])[:25]
res = {}
for u, d in L.items():
    if d.get("status") != 200 or not u.endswith("/"): continue
    ss = sentences(d["content_text"])
    kept = [s for s, n in ss if f" {n} " in corpus]
    lost = [s for s, n in ss if f" {n} " not in corpus]
    tt = terms(d["content_text"])
    res[u] = {"sentences": len(ss), "kept": len(kept), "lost_sentences": lost, "kept_sentences": kept,
              "top_terms": [(w, c, f" {w} " in corpus) for w, c in tt]}
json.dump(res, open(f"{S}/coverage.json", "w"), indent=1)
tot = sum(r["sentences"] for r in res.values()); kept = sum(r["kept"] for r in res.values())
print("overall sentences", tot, "kept", kept, f"{kept/tot:.1%}")
for u, r in res.items():
    miss = [w for w, c, ok in r["top_terms"] if not ok]
    print(f"{r['kept']:>3}/{r['sentences']:<3} {u[26:] or '/'}  missing terms: {miss[:8]}")
