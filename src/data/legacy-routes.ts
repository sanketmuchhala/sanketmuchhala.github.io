import { profile } from "./profile";

/**
 * Project detail pages from the previous version of this site. Each
 * numbered slug maps to the project id that now has its own page at
 * /projects/<id>/; the same slug names its write-up in _projects/<slug>.md.
 */
export const legacyProjectIds: Record<string, string> = {
  "00-lantern": "nerdplexity",
  "01-funny-news-aggregator": "funny-news",
  "02-ai-study-buddy": "ai-study-buddy",
  "03-ai-system-design-generator": "ai-system-design-generator",
  "04-customize-resume": "ai-resume-customizer",
  "05-linkedin-assistant": "linkedin-assistant",
  "06-house-price-ml-pipeline": "house-price-ml-pipeline",
  "07-mcp-project": "ai-job-application-agent",
  "08-rag-search-engine": "rag-search-engine",
  "09-playing-around-with-rag": "deepseek-r1-rag",
  "10-care-coordination": "care-coordination",
  "11-game-analytics": "game-analytics",
  "12-job-description-keyword-extractor": "jd-keyword-extractor",
  "13-location-based-file-sharing": "location-based-file-sharing",
  "14-regional-impact-of-patents": "regional-impact-of-patents",
  "15-superstore-sales-dashboard": "superstore-dashboard",
  "16-ai-slop-detector": "ai-slop-detector",
  "17-kemlang": "kemlang",
  "20-claudos": "claudos",
  "21-raichu": "raichu",
  "22-linkedin-connections": "linkedin-connections",
  "23-tallycart": "tallycart",
  "24-ruthie-realty": "ruthie-realty",
  "25-gtm-simulator": "preflight",
  "25-preflight": "preflight",
  "26-lex-orchestrator": "lex-orchestrator",
  "27-mirofish-api-server": "mirofish-api-server",
  "28-one-router": "one-router",
  "29-lattice-mcp-flight-recorder": "lattice",
  "30-jevgate-claimsignal": "claimsignal",
  "31-deliberation-engine": "deliberation-engine",
  "32-voice4-core": "voice4-core",
  "33-rtx-tracker": "rtx-tracker",
  "35-project-airnet": "airnet",
  "36-agentic-system-patterns": "agentic-system-patterns",
  "37-get-to-know-me-bot": "get-to-know-me-bot",
};

/** Legacy slugs whose content now lives somewhere other than a project page. */
const elsewhere: Record<string, string> = {
  "19-programming-language-graph": "/building/#language-lineage",
  "34-terminal-portfolio": profile.links.terminal,
};

/** Where each legacy URL now redirects. */
export const legacyProjectTargets: Record<string, string> = {
  ...Object.fromEntries(
    Object.entries(legacyProjectIds).map(([slug, id]) => [slug, `/projects/${id}/`]),
  ),
  ...elsewhere,
};

/** Every legacy project slug, including ones with no direct successor. */
export const legacyProjectSlugs = Object.keys(legacyProjectTargets).sort();
