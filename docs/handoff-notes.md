# Handoff notes

## Where Kimi stopped

Kimi built this branch (`kimi/work`) on top of `d44fe22`, in 16 commits
from `87dd6cc` to `a9e493a` (2026-12-09, 01:28–02:34). Its last commit was:

    a9e493a feat(skill-map): add story walkthroughs, deep links, and keyboard navigation

Left uncommitted in the worktree at that point:

- `skill-map/index.html` and `skill-map/graph.js` staged for deletion
  (the old standalone template, replaced by the `/skill-map/` app route)
- README and `docs/skill-map-updating.md` edits describing the app route

## Where Claude took over

Everything from `aead470` onward (2026-12-09, 02:45) is Claude's:

| Commit | What |
|---|---|
| `aead470` | Finished Kimi's skill-map WIP: committed the template deletion and doc edits, removed an unused import. |
| `3f3c543` | Fixed the skill-map force layout. Heavily linked nodes summed link pulls into a runaway step (positions reached ~1e196), so the canvas drew nothing. Link strength now scales by the weaker end's degree, and per-tick speed is capped. |
| `af007eb` | Ported the projects waveform from `redesign/minimal`: language-stacked pointed bars, and a click-to-open spine focus view with view transitions, arrow-key switching, and `#project-<id>` deep links. |
| `7f950e9` | Data fixes on Kimi's project list: restored repository-verified years (13 had been moved to 2024) and removed the `kemlang.dev` link, which does not resolve. |

Kept from Kimi as-is: the home header graphic, the intro, easter eggs,
the `/spaces` page, the skill map, nav, and quick-jump.

## Related branches

- `redesign/minimal`: Claude's parallel branch, where the waveform,
  building page, and line counts were first built.
- `feat/seo-geo-agents`: 4-agent parallel SEO, GEO & AI-agent visibility
  sprint merged into `main` (`ba448b4`):
  - **Claude**: restored 36 indexable `/projects/<id>/` write-up pages from
    `_projects/*.md`, `noindex` legacy redirects, homepage `<h1>`, and full
    crawlable SSR DOM across `/`, `/projects/`, `/experience/`, and `/skill-map/`.
  - **Codex**: added build-time `/llms.txt`, `/llms-full.txt`, `/profile.json`,
    `/projects.md`, `/resume.md`, `/feed.xml`, `/.well-known/agent-card.json`,
    `/.well-known/security.txt`, and `/humans.txt`.
  - **Kimi**: added Schema.org JSON-LD (`Person`, `WebSite`, `ProfilePage`,
    `CollectionPage`, `ItemList`, `SoftwareSourceCode`, `FAQPage`, `BreadcrumbList`),
    explicit AI-crawler rules in `robots.ts`, `<head>` discovery links, and
    `public/resume/index.html` SEO parity.
  - **AGY**: built `scripts/verify-seo-geo.mjs` (`npm run verify:seo`), wired
    cross-branch project JSON-LD + sitemap project URLs + CI gate in
    `.github/workflows/deploy.yml`, and merged everything into `main`.
- Before merging anything to `main`, switch GitHub Pages to deploy from
  GitHub Actions.
