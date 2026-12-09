export type ProjectCategory = "ai" | "tools" | "web";

export const projectCategories: { id: ProjectCategory | "all"; label: string }[] =
  [
    { id: "all", label: "All" },
    { id: "ai", label: "AI / ML" },
    { id: "tools", label: "Tools & Languages" },
    { id: "web", label: "Web & Games" },
  ];

export type Project = {
  /** Stable id, also used for the row's DOM id and quick-jump. */
  id: string;
  name: string;
  /** One line, shown in the default collapsed row. */
  summary: string;
  category: ProjectCategory;
  /** Year started. Omitted when not verified. */
  year?: number;
  /** Short domain label shown next to the year. */
  domain: string;
  /** Primary live URL, if the project is deployed. */
  live?: string;
  /** Extra live surfaces, e.g. an app alongside a marketing site. */
  liveExtra?: { label: string; href: string }[];
  repo?: string;
  /** Revealed when a row is expanded. */
  stack: string[];
  highlight: string;
};

export const projects: Project[] = [
  {
    id: "mattergraph",
    name: "MatterGraph",
    summary:
      "Legal-tech platform with an AI fact graph, contradiction detection, evidence tracking, and multi-agent client intake.",
    category: "ai",
    year: 2026,
    domain: "Legal tech",
    live: "https://getmattergraph.com",
    liveExtra: [
      // TODO: confirm pilot URL before deploy — not listed in SITE_INVENTORY.md.
      { label: "pilot app", href: "https://pilot.mattergraph.app" },
    ],
    stack: ["Next.js", "TypeScript", "Multi-agent", "LLM"],
    highlight:
      "Turns a client's account into a sourced chronology. Every extracted event keeps a pointer to the sentence it came from, conflicts are surfaced as review items, and attorneys keep final judgment.",
  },
  {
    id: "merchant",
    name: "Merchant",
    summary:
      "Compares ticket prices across resale marketplaces and shows what's playing near you tonight.",
    category: "web",
    domain: "Consumer",
    live: "https://merchantgo.com",
    stack: ["Web", "iOS"],
    highlight:
      "Section-level price comparison, price trends, and alerts that check every seller every 15 minutes and notify once when a seat drops below your price.",
  },
  {
    id: "one-router",
    name: "OneRouter",
    summary:
      "Multi-provider LLM inference router and TUI for latency and cost arbitrage across free and paid models.",
    category: "tools",
    year: 2026,
    domain: "Inference",
    repo: "https://github.com/sanketmuchhala/one-router",
    stack: ["TypeScript", "Node.js", "TUI", "npm"],
    highlight:
      "One OpenAI-compatible endpoint that profiles each request, picks the best healthy provider, and falls back on rate limits. The terminal dashboard tracks P95 latency, RPS, and cost savings live.",
  },
  {
    id: "preflight",
    name: "GTM Simulation Lab",
    summary:
      "Multi-agent buyer persona simulation with an interactive Idea Studio, clarity scoring, and scope locking.",
    category: "ai",
    year: 2026,
    domain: "Simulation",
    live: "https://gtm-s-imulator.vercel.app",
    repo: "https://github.com/sanketmuchhala/PreFlight",
    stack: ["Vue 3", "Flask", "Python", "Multi-agent"],
    highlight:
      "Generates buyer personas from your ICP, scores every persona against every cold-email angle three times in shuffled order, and only names a winner that holds across runs. Built on the MiroFish swarm engine.",
  },
  {
    id: "claimsignal",
    name: "ClaimSignal (JevGate)",
    summary:
      "Real-time insurance claims triage with confidence-threshold routing to LLM fallback and human review.",
    category: "ai",
    year: 2026,
    domain: "Insurance",
    repo: "https://github.com/sanketmuchhala/ClaimSignal",
    liveExtra: [
      { label: "JevGate repo", href: "https://github.com/sanketmuchhala/jevgate" },
    ],
    stack: ["TypeScript", "Cloudflare Workers AI", "Python", "FastAPI"],
    highlight:
      "A non-autoregressive decision model scores claim type, fraud indicators, and review needs in one call. Uncertain claims get an LLM second opinion, and a paired benchmark compares it with an LLM-only baseline.",
  },
  {
    id: "lattice",
    name: "Lattice",
    summary:
      "Security scanner and out-of-band flight recorder for Model Context Protocol agents.",
    category: "tools",
    year: 2026,
    domain: "Security",
    stack: ["TypeScript", "PostgreSQL", "GraphRAG", "GitHub Actions"],
    highlight:
      "Maps every agent, server, tool, and data flow into one evidence graph, detects tool-definition drift, and runs as a CI check on every PR. Repository is private.",
  },
  {
    id: "lex-orchestrator",
    name: "LexOrchestrator",
    summary:
      "Open-source multi-agent legal workflow with citation validation and adversarial review.",
    category: "ai",
    year: 2024,
    domain: "Legal tech",
    live: "https://lex-orchestrator.vercel.app",
    repo: "https://github.com/sanketmuchhala/LexOrchestrator",
    stack: ["Next.js", "TypeScript", "Supabase", "RAG", "MCP"],
    highlight:
      "A multi-agent orchestration pipeline with hybrid RAG retrieval, citation verification, adversarial review, and eval scoring in a structured workspace.",
  },
  {
    id: "deliberation-engine",
    name: "Deliberation Engine",
    summary:
      "Proposer and Critic agents turn a vague feature request into an audited, scope-bounded decision document.",
    category: "ai",
    year: 2026,
    domain: "Agents",
    repo: "https://github.com/sanketmuchhala/deliberation-engine",
    stack: ["Python", "LLM", "Multi-agent"],
    highlight:
      "Python owns the issue ledger and stopping rules while the models only argue, so the summary can't drop an escalated risk or invent agreed scope.",
  },
  {
    id: "voice4-core",
    name: "Voice 4.0 Core",
    summary:
      "Low-latency Hinglish voice agent prototype for noisy 8 kHz contact-center calls.",
    category: "ai",
    year: 2026,
    domain: "Speech",
    repo: "https://github.com/sanketmuchhala/voice4-core",
    stack: ["Python", "faster-whisper", "Streamlit"],
    highlight:
      "Server-side transcription with word timestamps and alternate hypotheses, and an agent that asks to clarify only when the uncertainty actually matters.",
  },
  {
    id: "language-lineage",
    name: "Language Lineage",
    summary:
      "Interactive Cytoscape.js graph of what programming languages, compilers, and runtimes are built in.",
    category: "web",
    year: 2024,
    domain: "Data viz",
    live: "https://www.languagelineage.org",
    repo: "https://github.com/sanketmuchhala/LanguageLineage",
    stack: ["React", "TypeScript", "Cytoscape.js", "Vite"],
    highlight:
      "Maps compiler bootstrapping chains, runtimes, and influence across 204 languages and 550 relationships, with cited and confidence-scored edges.",
  },
  {
    id: "nerdplexity",
    name: "Nerdplexity",
    summary:
      "Local-first LLM workbench for comparing local and hosted models, with run history and benchmarks.",
    category: "tools",
    year: 2025,
    domain: "LLM tooling",
    live: "https://nerdplexity-server.vercel.app",
    repo: "https://github.com/sanketmuchhala/Nerdplexity",
    stack: ["TypeScript", "Ollama", "OpenAI-compatible APIs"],
    highlight:
      "Bring-your-own-keys chat across local and hosted providers, bounded tools, a free-model router, and graded benchmarks that rank models on your own results.",
  },
  {
    id: "persona-pundit",
    name: "PersonaPundit",
    summary:
      "Pre-dispatch cash-on-delivery decision layer for Shopify D2C brands, backed by Supabase PostgreSQL.",
    category: "web",
    year: 2026,
    domain: "E-commerce",
    // TODO: confirm live URL before deploy — not listed in SITE_INVENTORY.md.
    live: "https://personapunditai-v2.vercel.app",
    stack: ["TypeScript", "Supabase", "PostgreSQL"],
    highlight:
      "Decides proceed, verify, require prepaid, or hold for each COD order with reasons, and measures net savings against a randomized holdout.",
  },
  {
    id: "rtx-tracker",
    name: "RTX 5090 Tracker",
    summary:
      "Restock tracker for the RTX 5090 Founders Edition at MSRP, with a TimesFM forecast of the next drop.",
    category: "tools",
    year: 2026,
    domain: "Forecasting",
    live: "https://sanketmuchhala.com/rtx-tracker/",
    repo: "https://github.com/sanketmuchhala/rtx-tracker",
    stack: ["Python", "TimesFM", "GitHub Actions", "Railway"],
    highlight:
      "Checks retailer product pages every 15 minutes and keeps a verified restock dataset, including what was deliberately excluded and why.",
  },
  {
    id: "kemlang",
    name: "KemLang",
    summary:
      "Programming language in Python with Gujarati keywords, a lexer, parser, AST, interpreter, CLI, and web playground.",
    category: "tools",
    year: 2024,
    domain: "Languages",
    live: "https://www.kemlang.cloud",
    liveExtra: [{ label: "kemlang.dev", href: "https://kemlang.dev" }],
    repo: "https://github.com/sanketmuchhala/kemlang-py",
    stack: ["Python", "Interpreter", "CLI"],
    highlight:
      "A modular interpreter pipeline from tokenizer to runtime, with Gujarati keywords over familiar syntax and a browser playground.",
  },
  {
    id: "funny-news",
    name: "Funny News",
    summary:
      "AI-curated feed of the funniest and most absurd news stories, with a network-graph view.",
    category: "web",
    year: 2025,
    domain: "Media",
    live: "https://www.funnynews.club",
    repo: "https://github.com/sanketmuchhala/NewsSite",
    stack: ["Next.js", "TypeScript", "Gemini", "PostgreSQL"],
    highlight:
      "Discovers and ranks absurd stories with Gemini, stores them in PostgreSQL, and links related stories in an interactive graph.",
  },
  {
    id: "raichu",
    name: "Raichu",
    summary:
      "8x8 abstract strategy web game with hierarchical captures, AI opponents, and online multiplayer.",
    category: "web",
    year: 2024,
    domain: "Games",
    live: "https://raichu.live",
    repo: "https://github.com/sanketmuchhala/Raichu",
    stack: ["React", "TypeScript", "Vite", "Minimax"],
    highlight:
      "Blends chess and checkers rules; the AI opponent uses minimax with alpha-beta pruning.",
  },
  {
    id: "airnet",
    name: "AirNet",
    summary:
      "Network-theory visualization of the US flight network with shortest paths and a hub-failure simulator.",
    category: "web",
    year: 2025,
    domain: "Data viz",
    live: "https://network-graph-delta.vercel.app",
    repo: "https://github.com/sanketmuchhala/Project-AirNet",
    stack: ["React", "Leaflet", "Vite"],
    highlight:
      "120+ real airports, degrees of separation, top hubs, airline filters, and a simulator that knocks out a hub to show how failures cascade.",
  },
];

/** Full archive of everything else lives on GitHub. */
export const projectsArchiveUrl = "https://github.com/sanketmuchhala?tab=repositories";
