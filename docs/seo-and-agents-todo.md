# SEO and AI-agent TODO

Planned work, collected from the placeholder files that used to live in `src/agents/` and `src/seo/`. Nothing here is built yet.

## `metadata-checklist`

SEO: Upgrades to wire into existing files when ready:
1. src/app/layout.tsx
   - Add openGraph.images + twitter.card = "summary_large_image" + twitter.images
   - Add robots.googleBot = { index: true, follow: true, "max-image-preview": "large" }
   - Render <JsonLd /> from src/seo/json-ld.tsx
   - Add alternates.types for /feed.xml and /llms.txt
2. src/app/robots.ts
   - Optionally list AI retrieval/search crawlers explicitly
     (OAI-SearchBot, Claude-SearchBot, PerplexityBot, GPTBot, ClaudeBot)

## `og-image`

SEO: Social preview image placeholder.
Create a 1200x630 OpenGraph / Twitter card image at:
  public/og-image.png (or src/app/opengraph-image.png)

Then wire it into src/app/layout.tsx:
- openGraph.images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "..." }]
- twitter.card: "summary_large_image"
- twitter.images: ["/og-image.png"]

## `json-ld`

SEO: JSON-LD structured data component.
Planned schemas to build here and render in src/app/layout.tsx + key pages:
- Person (name, jobTitle, url, sameAs GitHub/LinkedIn/X, skills, alumniOf)
- WebSite (name, url, description)
- ItemList / SoftwareSourceCode (for /projects/ and /building/)
- BlogPosting (for /writing/ posts)

## `feed`

SEO: RSS / Atom feed generator for writing posts.
Wire into: src/app/feed.xml/route.ts (with `export const dynamic = "force-static"`).
Pull posts from src/data/writing.ts and link via `alternates.types` in src/app/layout.tsx.

## `manifest`

SEO: Web app manifest builder.
Wire into: src/app/manifest.ts (with `export const dynamic = "force-static"`).
Include: site name, short_name, description, start_url, display,
background_color, theme_color, and icons.

## `llms-txt`

AI Agents: Concise /llms.txt Markdown index generator.
Wire into: src/app/llms.txt/route.ts (with `export const dynamic = "force-static"`).
Pull from src/data/{profile,projects,certifications,writing}.ts and link to
/llms-full.txt, /profile.json, /projects.md, and /resume.md.

## `llms-full-txt`

AI Agents: Complete /llms-full.txt single-file portfolio dump generator.
Wire into: src/app/llms-full.txt/route.ts (with `export const dynamic = "force-static"`).
Emit full bio, active builds, all projects + stacks + LOC, certifications,
skills, writing, and resume summary in clean Markdown for 1-shot agent ingestion.

## `profile-json`

AI Agents: Structured /profile.json generator (or JSON Resume format).
Wire into: src/app/profile.json/route.ts (with `export const dynamic = "force-static"`).
Export clean machine-readable JSON of bio, links, skills, active builds,
projects, and certifications from src/data/*.

## `projects-md`

AI Agents: Pure Markdown mirror of the Projects & Building pages (/projects.md).
Wire into: src/app/projects.md/route.ts (with `export const dynamic = "force-static"`).
Pull from src/data/projects.ts + src/data/project-loc.ts with zero HTML noise.

## `resume-md`

AI Agents: Pure Markdown mirror of the Resume page (/resume.md).
Wire into: src/app/resume.md/route.ts (with `export const dynamic = "force-static"`).
Emit structured experience, education, skills, certifications, and projects in Markdown.

## `agent-card`

AI Agents: Optional A2A / agent discovery card template.
Output target when ready: public/.well-known/agent-card.json
(or src/app/.well-known/agent-card.json/route.ts with `force-static`).
Point to /llms.txt, /llms-full.txt, /profile.json, and contact metadata.

