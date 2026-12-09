# sanketmuchhala.com

Personal site and project index for Sanket Muchhala. A centered,
image-free index of projects, products in progress, interactive spaces,
writing, and certifications, with first-class light and dark modes.

Built with Next.js (App Router), TypeScript, and Tailwind CSS, exported as a
static site and served from GitHub Pages at `sanketmuchhala.com`.

## Develop

Requires Node.js 20.9 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
```

| Command | What it does |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | Runs `prebuild` (`generate-well-known.mjs`), then static export to `out/` |
| `npm run start` | Serve `out/` locally |
| `npm run lint` | ESLint |
| `npm run typecheck` | Generate route types, then `tsc --noEmit` |
| `npm run verify:seo` | Strict SEO, GEO, JSON-LD, link, and agent-endpoint audit against `out/` |

## Editing content

All content lives in typed modules under `src/data/`; layout components never
need to change to add or update an entry.

| File | Holds |
|---|---|
| `src/data/profile.ts` | Name, intro copy, contact and utility links, interactive spaces, hidden-mechanic URLs |
| `src/data/projects.ts` | Project index rows, categories, building group, and expanded details |
| `src/data/project-loc.ts` | Lines-of-code counts and language splits per project |
| `src/data/writing.ts` | Writing list (newest first) |
| `src/data/certifications.ts` | Certifications and credential links |
| `src/data/legacy-routes.ts` | Redirect targets for URLs from the previous site |

Writing hosted on this site lives in `content/writing/<slug>.html` (authored
HTML) and is served at `/blogs/<slug>/`. Add the matching entry to
`src/data/writing.ts`.

## Structure

```
src/
  app/              routes: home, /projects/, /projects/[slug]/, /building/, /experience/,
                    /writing/, /certifications/, /spaces/, /skill-map/, /terminal/,
                    /blogs/[slug]/, legacy redirects, robots, sitemap, manifest,
                    and static agent exports (/llms.txt, /llms-full.txt, /profile.json,
                    /projects.md, /resume.md, /feed.xml)
  components/       header, intro + frontier compute pulse, project wave + index,
                    experience timeline, building list, spaces, skill graph, json-ld,
                    sections, quick jump, theme toggle, claudos overlay
  data/             typed content modules
  lib/              theme, site metadata, Schema.org structured data, project write-up
                    parser, agent export builders, frontier/market data loaders
content/writing/    long-form posts
public/             static files served as-is (CNAME, .nojekyll, favicon, resume,
                    .well-known/agent-card.json, .well-known/security.txt, humans.txt)
skill-map/          generated graph data and the pipeline source that curates it
scripts/            skill-map pipeline (Python), well-known generator & SEO/GEO verifier (Node)
_projects/          long-form project write-ups rendered into /projects/<id>/ at build time
```

## Design system

- **Theme tokens**: `--bg`, `--surface`, `--surface-hover`,
  `--surface-elevated`, `--text-primary`, `--text-secondary`, `--text-muted`,
  `--border`, and `--accent` are defined per mode in `src/app/globals.css` and
  mapped to Tailwind colors (`bg-bg`, `text-primary`, `border-border`, ...).
  The `dark:` variant follows the `data-theme` attribute.
- **Canvas tokens**: `--canvas-stroke`, `--canvas-stroke-strong`,
  `--canvas-dot`, and `--canvas-glow` drive the generative header graphic, so
  it re-skins instantly on theme change.
- **No flash**: a blocking script in `<head>` applies the saved theme, or the
  OS preference, before first paint.
- **Contrast**: all text tokens are at least 4.5:1 against every surface in
  both modes.
- **Type**: Geist Sans for text, Geist Mono for metadata (years, tags, hints),
  with tabular numerals for dates and counts. Instrument Serif italic is the
  single editorial accent face (intro phrases wrapped in `*asterisks*` in
  `src/data/profile.ts`).

## Pages

The homepage is just the centered intro. Each section has its own page,
reached from the nav or the command palette: `/projects/` (an interactive
waveform sized by lines of code, with the full scannable list as its table
view), `/building/` (products in active development), `/writing/`,
`/certifications/`, and `/spaces/`. The header, page, and footer sit in an
invisible frame so the window keeps desktop proportions on portrait screens.

## Signature graphic

The header renders a dot-matrix "signal field" on a lightweight canvas:
layered sine fields drift each dot's energy and the pointer injects energy
locally, linking energized dots with hairlines. It reads its colors from the
canvas tokens, pauses off-screen, honors `prefers-reduced-motion`, and caps
device pixel ratio at 2 to stay at 60fps.

## Keyboard

| Key | Action |
|---|---|
| `/` or `⌘K` / `Ctrl+K` | Command palette: sections, projects, spaces, posts, actions |
| `T` | Toggle light and dark mode |

Links of the form `/projects/#project-<id>` open and select that project's
bar on the wave chart (or its row in the list view).

## Hidden mechanics

Carried over from the previous site, kept understated:

- The **SM monogram** by the intro boots a small laptop overlay running the
  browser desktop simulator (also reachable from the palette as
  "Boot the laptop"). The iframe mounts on first open and stays mounted.
- The intro **postscript** links the RTX 5090 tracker.
- The console prints a two-line signature — no tracking anywhere.

## Skill map

`/skill-map/` is an app route: a bespoke canvas force graph over the
generated knowledge graph — drag to pan, scroll to zoom, click for evidence,
arrow keys hop between nodes, `f` filters. Tier views (core/full/technical),
type filters, live search, and six story walkthroughs with an accent path
through the graph. Deep links (`?node=`, `?story=`, `?view=`) are shareable,
and a server-rendered text index keeps no-JS visitors and crawlers covered.
The data is `skill-map/data.generated.json`, produced by
`scripts/build_skill_map.py`; see `docs/skill-map-updating.md`. Regenerate
with `python3 scripts/build_skill_map.py` after curating `skill-map/source/`.

## SEO, GEO & AI-agent endpoints

All machine-readable endpoints are generated at build time from `src/data/*`,
`skill-map/data.generated.json`, and `content/writing/*.html`:

- **Search & structured data**: `/robots.txt` (explicitly allows major AI search/retrieval crawlers), `/sitemap.xml` (47 canonical HTML pages including all 36 `/projects/<id>/` write-ups), and Schema.org JSON-LD (`Person`, `WebSite`, `ProfilePage`, `CollectionPage`, `ItemList`, `SoftwareSourceCode`, `FAQPage`, `BreadcrumbList`).
- **Agent discovery & mirrors**: `/llms.txt`, `/llms-full.txt`, `/profile.json`, `/projects.md`, `/resume.md`, `/feed.xml`, `/.well-known/agent-card.json`, `/.well-known/security.txt`, and `/humans.txt`.
- **Verification**: `npm run verify:seo` (`scripts/verify-seo-geo.mjs`) validates every HTML page, JSON-LD block, internal link, sitemap URL, and static discovery file in `out/`.

## Deploy

`.github/workflows/deploy.yml` lints, typechecks, builds, runs `npm run verify:seo`,
and publishes `out/` on every push to `main`. In the repository settings, Pages must use
**Source: GitHub Actions**. The custom domain comes from `public/CNAME`.
