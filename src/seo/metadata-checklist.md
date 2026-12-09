<!--
plz look at us sanky

SEO: Upgrades to wire into existing files when ready:
1. src/app/layout.tsx
   - Add openGraph.images + twitter.card = "summary_large_image" + twitter.images
   - Add robots.googleBot = { index: true, follow: true, "max-image-preview": "large" }
   - Render <JsonLd /> from src/seo/json-ld.tsx
   - Add alternates.types for /feed.xml and /llms.txt
2. src/app/robots.ts
   - Optionally list AI retrieval/search crawlers explicitly
     (OAI-SearchBot, Claude-SearchBot, PerplexityBot, GPTBot, ClaudeBot)
-->
