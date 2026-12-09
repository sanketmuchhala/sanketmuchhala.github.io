# sanketmuchhala.com

Personal site and project index for Sanket Muchhala. A centered,
single-column home with a short intro, and separate pages for projects,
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
| `npm run dev` | Dev server (rebuilds `/skill-map/` first) |
| `npm run build` | Static export to `out/` |
| `npm run start` | Serve `out/` locally |
| `npm run lint` | ESLint |
| `npm run typecheck` | Generate route types, then `tsc --noEmit` |
| `npm run skill-map` | Rebuild only the standalone `/skill-map/` page |

## Editing content

All content lives in typed modules under `src/data/`; layout components never
need to change to add or update an entry.

| File | Holds |
|---|---|
| `src/data/profile.ts` | Name, intro copy, contact and utility links, interactive spaces |
| `src/data/projects.ts` | Project index rows, categories, and expanded details |
| `src/data/writing.ts` | Writing list (newest first) |
| `src/data/certifications.ts` | Certifications and credential links |
| `src/data/legacy-routes.ts` | Redirect targets for URLs from the previous site |

Writing hosted on this site lives in `content/writing/<slug>.html` (authored
HTML) and is served at `/blogs/<slug>/`. Add the matching entry to
`src/data/writing.ts`.

## Structure

```
src/
  app/              routes: home, /projects, /certifications, /writing, /blogs/[slug],
                    legacy redirects, robots, sitemap
  components/       header, intro, project index, sections, quick jump, theme toggle
  data/             typed content modules
  lib/theme.ts      theme storage and the pre-paint init script
content/writing/    long-form posts
public/             static files served as-is (CNAME, favicon, resume)
skill-map/          knowledge-graph template, renderer, and generated data
scripts/            skill-map pipeline (Python) and page builder (Node)
_projects/          project write-ups used as evidence by the skill-map pipeline
```

## Design system

- **Theme tokens**: `--bg`, `--surface`, `--surface-hover`, `--text-primary`,
  `--text-secondary`, `--text-muted`, `--border`, and `--accent` are defined
  per mode in `src/app/globals.css` and mapped to Tailwind colors
  (`bg-bg`, `text-primary`, `border-border`, ...). The `dark:` variant follows
  the `data-theme` attribute.
- **No flash**: a blocking script in `<head>` applies the saved theme, or the
  OS preference, before first paint.
- **Contrast**: all text tokens are at least 4.5:1 against every surface in
  both modes.
- **Type**: Geist Sans for text, Geist Mono for metadata (years, tags, hints),
  with tabular numerals for dates and counts.

## Keyboard

| Key | Action |
|---|---|
| `/` or `⌘K` / `Ctrl+K` | Jump to a page, project, space, or post |
| `T` | Toggle light and dark mode |

Links of the form `/projects/#project-<id>` open and scroll to that project's row.

## Skill map

`/skill-map/` is a standalone page generated at build time by
`scripts/build-skill-map-page.mjs` from `skill-map/index.html`,
`skill-map/graph.js`, and `skill-map/data.generated.json`. The data itself is
produced by `scripts/build_skill_map.py`; see `docs/skill-map-updating.md`.

## Deploy

`.github/workflows/deploy.yml` lints, typechecks, builds, and publishes `out/`
on every push to `main`. In the repository settings, Pages must use
**Source: GitHub Actions**. The custom domain comes from `public/CNAME`.
