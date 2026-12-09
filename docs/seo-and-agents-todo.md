# SEO, GEO & AI-Agent Visibility Status

All items from the original SEO and AI-agent backlog are now implemented, wired into the Next.js static export (`output: "export"`, `trailingSlash: true`), and enforced in CI via `npm run verify:seo` (`scripts/verify-seo-geo.mjs`).

## Completed

| Item | Status | Implementation |
|---|---|---|
| Metadata & discovery `<head>` | Done | `src/app/layout.tsx`, `src/lib/site-metadata.ts` (`googleBot` directives, canonical URLs, `og:image`, `twitter:card`, `alternates.types` for `/feed.xml`, `<link>` discovery tags for `/llms.txt`, `/profile.json`, `/humans.txt`) |
| Social preview image (`1200x630`) | Done | `public/social-preview.png` wired via `socialImage` in `src/lib/site-metadata.ts` and `public/resume/index.html` |
| Schema.org JSON-LD `@graph` | Done | `src/lib/structured-data.ts`, `src/components/json-ld.tsx` (`Person`, `WebSite`, `ProfilePage`, `CollectionPage`, `ItemList`, `SoftwareSourceCode`, `SoftwareApplication`, `WebApplication`, `BlogPosting`, `FAQPage`, `BreadcrumbList`) + `public/resume/index.html` parity |
| AI crawler rules (`robots.txt`) | Done | `src/app/robots.ts` (`*` + `OAI-SearchBot`, `ChatGPT-User`, `GPTBot`, `Claude-SearchBot`, `Claude-User`, `ClaudeBot`, `PerplexityBot`, `Perplexity-User`, `Google-Extended`, `Applebot-Extended`) |
| XML sitemap (`sitemap.xml`) | Done | `src/app/sitemap.ts` (all 47 canonical HTML routes including all 36 `/projects/<id>/` pages; non-HTML agent files excluded by design) |
| RSS 2.0 feed (`/feed.xml`) | Done | `src/app/feed.xml/route.ts` + `buildFeedXml()` in `src/lib/agent-exports.ts` |
| Web app manifest (`/manifest.webmanifest`) | Done | `src/app/manifest.ts` |
| `/llms.txt` | Done | `src/app/llms.txt/route.ts` + `buildLlmsTxt()` |
| `/llms-full.txt` | Done | `src/app/llms-full.txt/route.ts` + `buildLlmsFullTxt()` |
| `/profile.json` | Done | `src/app/profile.json/route.ts` + `buildProfileJson()` (JSON Resume + portfolio/agent discovery fields) |
| `/projects.md` | Done | `src/app/projects.md/route.ts` + `buildProjectsMd()` |
| `/resume.md` | Done | `src/app/resume.md/route.ts` + `buildResumeMd()` |
| `/.well-known/agent-card.json` | Done | Generated at `prebuild` via `scripts/generate-well-known.mjs` into `public/.well-known/agent-card.json` |
| `/.well-known/security.txt` & `/humans.txt` | Done | Generated at `prebuild` via `scripts/generate-well-known.mjs` into `public/.well-known/security.txt` and `public/humans.txt` |
| Crawlable SSR HTML & project write-ups | Done | `src/lib/project-content.ts`, `src/app/projects/[slug]/page.tsx` (36 canonical indexable `/projects/<id>/` pages + `noindex` legacy redirects), homepage `<h1>`, SSR DOM indexes on `/`, `/projects/`, `/experience/`, and `/skill-map/` |
| Automated CI verification gate | Done | `scripts/verify-seo-geo.mjs` (`npm run verify:seo`), wired into `.github/workflows/deploy.yml` |

## Ongoing Maintenance

- Run `npm run lint && npm run typecheck && npm run build && npm run verify:seo` before merging changes that affect routes, metadata, or `src/data/*`.
- When adding a new project in `src/data/projects.ts` (and optional write-up in `_projects/`), canonical `/projects/<id>/`, `sitemap.xml`, `llms-full.txt`, `profile.json`, and `projects.md` update automatically on build.
- After curating `skill-map/source/`, rebuild `skill-map/data.generated.json` via `python3 scripts/build_skill_map.py`; `Person.knowsAbout`, `/skill-map/`, `/llms-full.txt`, and `/profile.json` pick up the changes automatically.
