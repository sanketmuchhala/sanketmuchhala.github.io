# v2 → v3 handover: SEO and content, before and after

How much the original site (v2) gave search engines, page by page, and what the new site (v3) gives them instead. Every page's full text from both versions is in this folder, so later comparisons can work from the archived copies.

## Versions compared

| | Commit | Branch | Notes |
|---|---|---|---|
| **v2 (before)** | `28ad537eeb6753cd2cff76399579777be61f5805` (`28ad537`) | `main` | 2026-12-09 01:40 -0700, "docs: add complete inventory of existing site features and content". Jekyll site, built by GitHub Pages from `main`. The live site's `Last-Modified` header (Wed, 09 Dec 2026 08:41:08 GMT) matches this commit, so the crawl below is this commit. |
| **v3 (after)** | `fe27707f013e958b45ccec474b2d528d4bebca45` (`fe27707`) | `kimi/work` | 2026-12-09 04:43 -0700, "feat(home): simplify desktop entry and restore laptop frame". Next.js static export, built locally with `npm run build`. At capture time this commit was local only; GitHub's kimi/work was at 2e9684e. |

Captured on 2026-12-09. "Before" was crawled from https://sanketmuchhala.com at one request per second, starting from its sitemap and following internal links. "After" is every HTML file in the v3 production build (`out/`).

**How the comparison works:** both sides went through the same extractor (`scripts/extract.py`).
- **Content words** count only the page body. Header, nav, footer and dialogs are excluded, because every v3 page repeats about 150 words of menu and quick-jump list.
- **Whole-page words** are kept in the per-page files too.
- **Text checks:** a sentence counts as kept when the same words appear anywhere in v3's HTML, ignoring case and punctuation.

## Summary

| | v2 (before) | v3 (after) |
|---|---|---|
| Indexable pages on this site | 33 | 10 |
| URLs in sitemap.xml | 33 | 10 |
| Content words across indexable pages | 19,136 | 1,891 (10% of before) |
| Old sentences still present somewhere | 1,669 | 144 (8.6%) |
| Project detail pages | 27 real pages, 13,989 words | 0. 39 legacy URLs (38 project slugs plus `/blogs/`) are `noindex` redirect stubs |
| Structured data (JSON-LD) | Person on every page, CreativeWork on each project | none |
| Social share image (og:image) | `photos/export.png` | none |
| Homepage `<h1>` | "Sanket Muchhala" | none |

**Bottom line:** v3 is cleaner and has correct per-page SEO tags. But it gives search engines roughly a tenth of the text v2 did. The two problems that matter most:
- **Project detail pages:** v2's 27 project pages (161–1,029 words each) are now redirect stubs.
- **Projects page:** v3's `/projects/` page ships the details of only one project in its HTML; the other 35 render in the browser after it loads.

## How v2 helped SEO

**Strengths**
1. **Depth of content.** 27 project pages, each with its own title, description, H1 and a long write-up: problem, approach, stack and results. Together that's 13,989 words of topical text: RAG, MLOps, LLM agents, data science, healthcare analytics, geospatial, game analytics, iOS and more. This is the content that ranks for long-tail searches like "RAG search engine LangChain project" or "house price ML pipeline MLflow".
2. **Hub pages.**
   - `/projects/` listed all 27 projects with summaries (879 words).
   - `/skill-map/` shipped a full text index of capabilities, projects, experience and domains in its HTML (2,264 words).
   - The homepage (570 words) had About, Technologies & Tools, Education, Experience, Featured Projects, Blog and Certifications sections.
3. **Structured data.**
   - Every page carried a `Person` schema: name, job title, employer (Progressive Insurance), alma mater (Indiana University Bloomington), `knowsAbout`, and `sameAs` links to LinkedIn, GitHub and Twitter.
   - Project pages added `CreativeWork` with `dateCreated`.
   - This is what feeds Google's understanding of who "Sanket Muchhala" is.
4. **Meta coverage.** Every page had a description, `max-image-preview:large` robots directives, 8 Open Graph tags including an image, a `summary_large_image` Twitter card, and a keyword-rich title suffix ("AI Engineer & Data Scientist | Machine Learning Expert").
5. **Sitemap.** 33 URLs with image entries and lastmod dates.

**Weaknesses (worth knowing before mourning anything)**
1. **Every page's canonical tag pointed at the homepage.**
   - `_layouts/default.html` line 39 on `main` hard-codes `<link rel="canonical" href="https://sanketmuchhala.com/" />`, and `og:url` is also the homepage everywhere.
   - In effect, v2 told Google that every project page and the blog post were duplicates of the homepage.
   - Google treats canonicals as a hint, so some subpages may still have been indexed, but many were likely folded into the homepage.
   - **Check Google Search Console** (Pages → "Alternate page with proper canonical tag" / "Duplicate, Google chose different canonical") to see how much the project pages actually earned before treating their loss as a big hit.
2. **Dead sitemap entries.** The sitemap lists `/photography/` and `/photography/photos/`, both of which return 404.
3. **Broken internal links.** The site links to `/agent-guide.html` and `/docs.html`, which are also 404.
4. **Wrong email in structured data.** The `Person` schema lists `sanketmuchhala@gmail.com`. The confirmed address is `sanketmuchhala1@gmail.com`.
5. **Repetitive titles and keywords.** The same long keyword suffix sits on every title, plus a `meta keywords` tag that search engines ignore.
6. **Missing alt text.** 19 of 35 homepage images have no alt text.

## How v3 does

**Better than v2**
- Every real page has its own correct canonical, a unique description, a short clean title ("Projects · Sanket Muchhala"), and `index, follow`.
- Legacy URLs don't 404:
  - all 38 old `/projects/<slug>/` URLs and `/blogs/` return a "Moved" page that is `noindex, follow` and redirects instantly;
  - the redirects go to `/projects/#project-<id>`, `/building/#…` or `/writing/`.
- New indexable pages: `/building/`, `/certifications/`, `/writing/`, `/terminal/`, `/spaces/`.
- The blog post (`/blogs/ai-vs-human-brain/`) and the resume (`/resume/`) kept 100% of their text.
- A plain `robots.txt` with the sitemap; no dead sitemap entries.

**Worse than v2**
1. **Project content is gone from the HTML.**
   - The 27 old project pages are now stubs, and their write-ups are not on any v3 page (0 sentences kept on every one).
   - `/projects/` ships one project's summary in its HTML (the default selection); the other projects render only in the browser. Google does run JavaScript, but later and less reliably than it reads HTML.
   - Bing, LinkedIn previews and AI crawlers mostly don't run JavaScript at all.
2. **Redirect stubs are weaker than real redirects.**
   - GitHub Pages can't send 301s, so a meta refresh is the best available. Google treats an instant meta refresh roughly like a redirect.
   - But every stub's target is a `#fragment` URL, which Google indexes as plain `/projects/`.
   - So 27 distinct pages collapse into one page that doesn't contain their text.
3. **No structured data.** The `Person`, `Organization` and `EducationalOrganization` schema are gone. That weakens how Google connects "Sanket Muchhala" to the job title, employer, university and profiles.
4. **The homepage has no `<h1>` and 78 content words.**
   - The name appears only in the site header.
   - About, education, experience, featured projects and certifications are no longer on the homepage. Some of it lives on `/building/` and `/certifications/`; education and the experience timeline aren't on any page except `/resume/`.
5. **No share image.** There's no `og:image`, and the Twitter card is `summary`, not `summary_large_image`, so links shared on LinkedIn, X and Slack show no picture.
6. **Skill Map is mostly client-rendered.**
   - v3's `/skill-map/` ships 162 content words in its HTML: the type counts, tours, and an alphabetical list of technology names.
   - v2 shipped 2,264 words, with capabilities, projects, experience and domains each described.

## Core pages, before and after

| Page (old → new) | Content words before | after | Title before | Title after | H1 before | H1 after | Schema before | Schema after |
|---|---|---|---|---|---|---|---|---|
| `/` → `/` | 570 | 78 | AI Engineer & Data Scientist Portfolio - Sanket Muchhala \| AI Engineer & Data Scientist \| Machine Learning Expert | Sanket Muchhala — AI/ML Engineer | Sanket Muchhala | **none** | EducationalOrganization, Organization, Person | — |
| `/projects/` → `/projects/` | 879 | 57 | Projects - Sanket Muchhala \| AI Engineer & Data Scientist \| Machine Learning Expert | Projects · Sanket Muchhala | Projects | Projects | EducationalOrganization, Organization, Person | — |
| `/skill-map/` → `/skill-map/` | 2264 | 162 | Knowledge Graph - Sanket Muchhala \| AI Engineer & Data Scientist \| Machine Learning Expert | Skill Map · Sanket Muchhala | Sanket Muchhala — Engineering Knowledge Graph | Skill Map | EducationalOrganization, Organization, Person | — |
| `/blogs/` → `/writing/` | 51 | 20 | Blog - Sanket Muchhala \| AI Engineer & Data Scientist \| Machine Learning Expert | Writing · Sanket Muchhala | Blog | Writing | EducationalOrganization, Organization, Person | — |
| `/blogs/ai-vs-human-brain/` → `/blogs/ai-vs-human-brain/` | 846 | 837 | AI vs Human Brain - Sanket Muchhala \| AI Engineer & Data Scientist \| Machine Learning Expert | AI vs Human Brain · Sanket Muchhala | AI vs Human Brain | AI vs Human Brain | EducationalOrganization, Organization, Person | — |
| `/resume/` → `/resume/` | 537 | 537 | Sanket Muchhala – Resume | Sanket Muchhala – Resume | SANKET MUCHHALA | SANKET MUCHHALA | — | — |

## All new pages in v3 (indexable, excluding stubs)

| New page | Title | Content words | H1 | Description |
|---|---|---|---|---|
| `/` | Sanket Muchhala — AI/ML Engineer | 78 | **none** | Sanket Muchhala — AI/ML engineer building applied AI systems, LLM and agent workflows, and |
| `/blogs/ai-vs-human-brain/` | AI vs Human Brain · Sanket Muchhala | 837 | AI vs Human Brain | What AI really is, how it works, and whether machines can truly think. |
| `/building/` | Building · Sanket Muchhala | 93 | Building | Products Sanket Muchhala is actively building: MatterGraph, Merchant, and Language Lineage |
| `/certifications/` | Certifications · Sanket Muchhala | 32 | Certifications | Professional certifications held by Sanket Muchhala. |
| `/projects/` | Projects · Sanket Muchhala | 57 | Projects | Applied AI systems, agent workflows, developer tools, and web projects by Sanket Muchhala. |
| `/resume/` | Sanket Muchhala – Resume | 537 | SANKET MUCHHALA | Resume of Sanket Muchhala, AI/ML Engineer with 3+ years of experience building production- |
| `/skill-map/` | Skill Map · Sanket Muchhala | 162 | Skill Map | An explorable, evidence-backed graph of Sanket Muchhala's projects, technologies, capabili |
| `/spaces/` | Interactive spaces · Sanket Muchhala | 19 | Interactive spaces | Deeper standalone experiences: the terminal desktop, the skill graph, and the structured r |
| `/terminal/` | Terminal · Sanket Muchhala | 56 | Terminal | Explore Sanket Muchhala’s projects and profile through a small interactive terminal. |
| `/writing/` | Writing · Sanket Muchhala | 20 | Writing | Engineering notes and essays by Sanket Muchhala. |

## Old project pages and where they went

| Old URL | Project | Content words | Sentences still on new site | Now goes to |
|---|---|---|---|---|
| `/projects/00-lantern/` | Nerdplexity | 712 | 0/72 | `/projects/#project-nerdplexity` |
| `/projects/01-funny-news-aggregator/` | Funny News Aggregator | 1029 | 0/91 | `/projects/#project-funny-news` |
| `/projects/02-ai-study-buddy/` | AI Study Buddy | 653 | 0/61 | `/projects/#project-ai-study-buddy` |
| `/projects/03-ai-system-design-generator/` | AI System Design Generator | 964 | 0/100 | `/projects/#project-ai-system-design-generator` |
| `/projects/04-customize-resume/` | AI Resume Customizer | 892 | 0/95 | `/projects/#project-ai-resume-customizer` |
| `/projects/05-linkedin-assistant/` | LinkedIn Assistant | 861 | 0/85 | `/projects/#project-linkedin-assistant` |
| `/projects/06-house-price-ml-pipeline/` | House Price ML Pipeline | 970 | 0/102 | `/projects/#project-house-price-ml-pipeline` |
| `/projects/07-mcp-project/` | AI Job Application Agent with DeepSeek Integration | 805 | 0/67 | `/projects/#project-ai-job-application-agent` |
| `/projects/08-rag-search-engine/` | RAG Search Engine | 526 | 0/45 | `/projects/#project-rag-search-engine` |
| `/projects/09-playing-around-with-rag/` | Playing around with RAG: DeepSeek-R1 Implementation | 519 | 0/43 | `/projects/#project-deepseek-r1-rag` |
| `/projects/10-care-coordination/` | Care Coordination Healthcare | 621 | 0/46 | `/projects/#project-care-coordination` |
| `/projects/11-game-analytics/` | Live Chat and Gameplay Correlation | 648 | 0/49 | `/projects/#project-game-analytics` |
| `/projects/12-job-description-keyword-extractor/` | Job Description Keyword Extractor | 570 | 0/47 | `/projects/#project-jd-keyword-extractor` |
| `/projects/13-location-based-file-sharing/` | Location-Based File Sharing System | 551 | 0/47 | `/projects/#project-location-based-file-sharing` |
| `/projects/14-regional-impact-of-patents/` | Regional Impact of Patents | 618 | 0/47 | `/projects/#project-regional-impact-of-patents` |
| `/projects/15-superstore-sales-dashboard/` | Superstore Sales Management Dashboard | 596 | 0/48 | `/projects/#project-superstore-dashboard` |
| `/projects/16-ai-slop-detector/` | AI Slop Detector | 174 | 0/16 | `/projects/#project-ai-slop-detector` |
| `/projects/17-kemlang/` | KemLang | 188 | 0/18 | `/projects/#project-kemlang` |
| `/projects/19-programming-language-graph/` | LanguageLineage | 248 | 0/27 | `/building/#language-lineage` |
| `/projects/20-claudos/` | ClaudOS | 280 | 0/28 | `/projects/#project-claudos` |
| `/projects/21-raichu/` | Raichu | 350 | 0/36 | `/projects/#project-raichu` |
| `/projects/22-linkedin-connections/` | LinkedIn Connections | 223 | 0/17 | `/projects/#project-linkedin-connections` |
| `/projects/23-tallycart/` | TallyCart | 161 | 0/12 | `/projects/#project-tallycart` |
| `/projects/24-ruthie-realty/` | Ruthie Realty | 188 | 0/16 | `/projects/#project-ruthie-realty` |
| `/projects/25-gtm-simulator/` | GTM Simulator | 190 | 0/15 | `/projects/#project-preflight` |
| `/projects/26-lex-orchestrator/` | LexOrchestrator | 203 | 0/14 | `/projects/#project-lex-orchestrator` |
| `/projects/27-mirofish-api-server/` | Mirofish API Server | 249 | 0/17 | `/projects/#project-mirofish-api-server` |

## Pages that aren't affected by the switch

`/claudos/`, `/rtx-tracker/`, `/AI-System-Design-Generator/` and `/Customize-Resume/` are served by their own repositories' GitHub Pages (each repo has Pages enabled). Switching this repository to v3 doesn't change them. They appear in the data for completeness.

## What to do, in order of impact

1. **Give projects real pages again.** Generate `/projects/<id>/` from `src/data/projects.ts` with the full write-up.
   - Start by porting the v2 write-ups; every sentence is in `pages/before/projects__*.md` and `lost-text.md`.
   - Keep the old slugs, or point each old slug's stub at the new page rather than at a `#fragment`.
   - This recovers most of the lost content and long-tail reach.
2. **Put every project in `/projects/`'s HTML.** Render the list view (or a visually hidden but real list) on the server, so all names, summaries and stacks exist without JavaScript.
3. **Restore `Person` JSON-LD** in the root layout:
   - use v3's own profile data, with the email `sanketmuchhala1@gmail.com`;
   - include `sameAs` links for GitHub and LinkedIn;
   - add `CreativeWork` or `SoftwareSourceCode` on project pages.
4. **Give the homepage an `<h1>`.** Bring back a short paragraph of the old About, education and experience text, or link prominently to pages that hold it.
5. **Add an `og:image`** (a 1200×630 card) and switch the Twitter card to `summary_large_image`.
6. **Ship more of the Skill Map's text in its HTML:** each capability with its one-line evidence, as v2 did.
7. **After launch:** submit the new sitemap in Search Console, and watch Coverage and Performance for the old project URLs for 4–6 weeks.

## Files in this folder

| Path | What it is |
|---|---|
| `README.md` | This report |
| `url-map.csv` | Every v2 URL: title, content words, what v3 does with it, and how many of its sentences survive. Also lists every v3 page that's new. |
| `lost-text.md` | For each v2 page: its top terms, which of those terms are missing from all of v3, and every sentence that's gone |
| `pages/before/*.md` | Each v2 page: title, description, canonical, robots, headings, schema, OG/Twitter, image alts, the page's content text, and the full visible text |
| `pages/after/*.md` | The same for each v3 page, redirect stubs included |
| `raw-html/before/*.html` | The exact HTML the live v2 site served on 2026-12-09 |
| `data/before.json`, `data/after.json` | Everything the extractor captured, machine-readable |
| `data/coverage.json` | Per-page sentence and term coverage |
| `data/sitemap-*.xml`, `data/robots-*.txt` | Both versions' sitemap and robots.txt |
| `scripts/` | The crawler, extractor and report generator, for re-running the comparison |

## Re-running the comparison later

Run from any scratch directory. The scripts only read the site, never write to it.

```sh
S=$(mktemp -d); cp scripts/*.py "$S"
curl -s https://sanketmuchhala.com/sitemap.xml > "$S/live-sitemap.xml"
grep -o "<loc>[^<]*</loc>" "$S/live-sitemap.xml" | sed 's/<[^>]*>//g' > "$S/live-urls.txt"
python3 -I "$S/crawl_live.py" "$S"                      # crawl the live site (1 request/second)
npm run build                                           # build the branch to compare
cp out/sitemap.xml "$S/new-sitemap.xml"
grep -o "<loc>[^<]*</loc>" out/sitemap.xml | sed 's/<[^>]*>//g' > "$S/new-urls.txt"
python3 -I "$S/scan_new.py" "$S" out
python3 -I "$S/coverage.py" "$S"
```

After v3 goes live, the live crawl becomes the v3 baseline. Diff its `data/after.json` against this folder's `data/before.json` to see whether the lost content has been restored.
