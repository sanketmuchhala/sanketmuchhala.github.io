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
  /** Built with a team; a lines-of-code count covers the whole repository. */
  team?: boolean;
  /** Revealed when a row is expanded. */
  stack: string[];
  highlight: string;
};

export const projects: Project[] = [
  {
    id: "one-router",
    name: "OneRouter",
    summary:
      "One OpenAI- and Anthropic-compatible endpoint for free and local AI models, with automatic routing and a terminal model explorer.",
    category: "tools",
    year: 2026,
    domain: "Inference",
    live: "https://one-router.dev",
    repo: "https://github.com/sanketmuchhala/one-router",
    stack: ["TypeScript", "Node.js", "TUI", "npm"],
    highlight:
      "Profiles each request, ranks eligible providers, and falls back on rate limits. The terminal explorer shows provider availability, context limits, tool support, and ranking reasons, with model search and provider filters.",
  },
  {
    id: "jobsboard",
    name: "jobsboard.dev",
    summary:
      "Live tech jobs straight from employers' own ATS boards, for humans, curl, and AI agents. Hourly and free.",
    category: "tools",
    year: 2026,
    domain: "Jobs",
    live: "https://jobsboard.dev",
    repo: "https://github.com/sanketmuchhala/jobboard",
    stack: ["Python", "MCP", "Cloudflare Workers", "Static site"],
    highlight:
      "Reads company boards on Greenhouse, Lever, Ashby, and Workday every hour, keeps CS roles with a deterministic classifier, and publishes them as a site, JSON, Atom feeds, and an MCP server. Every Apply link goes to the employer.",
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
    year: 2026,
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
    year: 2025,
    domain: "Languages",
    live: "https://www.kemlang.cloud",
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
  {
    id: "claudos",
    name: "ClaudOS",
    summary:
      "A fully functional macOS desktop simulator in the browser: windows, dock, Finder, and system apps in vanilla JavaScript.",
    category: "web",
    year: 2026,
    domain: "Desktop sim",
    live: "https://sanketmuchhala.com/claudos/",
    repo: "https://github.com/sanketmuchhala/claudos",
    stack: ["JavaScript", "CSS", "UI/UX"],
    highlight:
      "Complete window management, a working dock and Finder, and authentic macOS UI/UX built with no framework at all.",
  },
  {
    id: "get-to-know-me-bot",
    name: "Get to Know Me Bot",
    summary:
      "Resume-grounded RAG chatbot that answers natural-language questions about my background, skills, and experience.",
    category: "ai",
    year: 2026,
    domain: "RAG",
    repo: "https://github.com/sanketmuchhala/get-to-know-me-bot",
    stack: ["Python", "LangChain", "ChromaDB", "Gemini"],
    highlight:
      "Recruiters and collaborators ask plain questions; retrieval grounds every answer in the resume with cited chunks.",
  },
  {
    id: "agentic-system-patterns",
    name: "Agentic System Patterns",
    summary:
      "Reference implementation for production-grade agents: reasoning separated from tool execution, persistent graph memory, ADRs.",
    category: "ai",
    year: 2026,
    domain: "Agents",
    repo: "https://github.com/sanketmuchhala/agentic-system-patterns",
    stack: ["Python", "GraphRAG", "Mermaid"],
    highlight:
      "Documents the architecture decisions behind durable agent state instead of demo-grade prompt chains.",
  },
  {
    id: "mirofish-api-server",
    name: "Mirofish API Server",
    summary:
      "Monetized prediction API on the MiroFish swarm engine: diverse AI agents debate and collectively predict outcomes.",
    category: "ai",
    year: 2026,
    domain: "API",
    repo: "https://github.com/sanketmuchhala/mirofish-api-server",
    stack: ["Python", "FastAPI", "Web3", "Docker"],
    highlight:
      "Multi-agent simulations with a paid API surface, built on the upstream swarm-prediction engine.",
  },
  {
    id: "ai-slop-detector",
    name: "AI Slop Detector",
    summary:
      "AI-vs-human text classifier with training, evaluation, and inference APIs for browser and server deployment.",
    category: "ai",
    year: 2026,
    domain: "NLP",
    repo: "https://github.com/sanketmuchhala/ai-slop-detector-model",
    stack: ["Python", "FastAPI", "NLP"],
    highlight:
      "REST endpoints for real-time classification, with the full train/eval pipeline in the repo.",
  },
  {
    id: "rag-search-engine",
    name: "RAG Search Engine",
    summary:
      "Multi-source question answering with GPT-3, LangChain, FAISS vector search, and PDF chunking.",
    category: "ai",
    year: 2025,
    domain: "Search",
    live: "https://filechatai-production.up.railway.app/",
    repo: "https://github.com/sanketmuchhala/FileChatAI",
    stack: ["GPT-3", "LangChain", "FAISS", "Python"],
    highlight:
      "Chat with documents: chunking, embeddings, and retrieval tuned for contextually relevant answers.",
  },
  {
    id: "deepseek-r1-rag",
    name: "RAG with DeepSeek-R1",
    summary:
      "Hands-on retrieval-augmented generation pipeline built around the DeepSeek-R1 model.",
    category: "ai",
    year: 2025,
    domain: "RAG",
    repo: "https://github.com/sanketmuchhala/RAG-Chatbot-Jupyter",
    stack: ["DeepSeek-R1", "LangChain", "FAISS", "Transformers"],
    highlight:
      "Jupyter-native experiments in vector search optimization and context-length management with open models.",
  },
  {
    id: "ai-study-buddy",
    name: "AI Study Buddy",
    summary:
      "Learning assistant with spaced repetition, adaptive recommendations, and interview-prep coaching.",
    category: "ai",
    year: 2025,
    domain: "Education",
    repo: "https://github.com/sanketmuchhala/AIStudyBuddy",
    stack: ["React", "TypeScript", "TailwindCSS"],
    highlight:
      "Cognitive-science-backed scheduling that adapts study plans to retention signals.",
  },
  {
    id: "ai-system-design-generator",
    name: "AI System Design Generator",
    summary:
      "Turns natural-language system descriptions into architecture diagrams and technical documentation.",
    category: "ai",
    year: 2025,
    domain: "Dev tools",
    live: "https://sanketmuchhala.com/AI-System-Design-Generator/",
    repo: "https://github.com/sanketmuchhala/AI-System-Design-Generator",
    stack: ["Python", "Diagram Generation", "LLMs"],
    highlight:
      "Pattern-recognition pipeline that renders diagrams plus docs from a plain prompt.",
  },
  {
    id: "ai-resume-customizer",
    name: "AI Resume Customizer",
    summary:
      "Tailors a resume to a job posting with the Gemini API, multi-format parsing, and client-side PDF generation.",
    category: "web",
    year: 2025,
    domain: "Dev tools",
    live: "https://sanketmuchhala.com/Customize-Resume/",
    repo: "https://github.com/sanketmuchhala/Customize-Resume",
    stack: ["JavaScript", "Gemini API", "PDF.js"],
    highlight:
      "Everything runs in the browser: parsing, AI rewriting, and PDF export with no server.",
  },
  {
    id: "ai-job-application-agent",
    name: "AI Job Application Agent",
    summary:
      "Job-application automation with DeepSeek integration for semantic field matching and contextual responses.",
    category: "ai",
    year: 2025,
    domain: "Automation",
    repo: "https://github.com/sanketmuchhala/ApplicationAgent",
    stack: ["Python", "DeepSeek", "MCP Protocol"],
    highlight:
      "Ultra-low-cost semantic form filling from a resume context, exposed through MCP.",
  },
  {
    id: "linkedin-assistant",
    name: "LinkedIn Assistant",
    summary:
      "Content creation, networking automation, and profile optimization driven by NLP.",
    category: "ai",
    year: 2025,
    domain: "Automation",
    repo: "https://github.com/sanketmuchhala/Linkedin-Assistant",
    stack: ["Python", "JavaScript", "LinkedIn API"],
    highlight:
      "Generates posts and outreach that adapt to a professional voice instead of sounding templated.",
  },
  {
    id: "linkedin-connections",
    name: "LinkedIn Connections",
    summary:
      "Network analysis that maps connections to job opportunities and suggests warm introduction paths.",
    category: "ai",
    year: 2026,
    domain: "Network analysis",
    repo: "https://github.com/sanketmuchhala/Linkedin-Connections",
    stack: ["Python", "NetworkX", "NLP"],
    highlight:
      "Graph analytics over your own export: who to reach out to for which role, and through whom.",
  },
  {
    id: "jd-keyword-extractor",
    name: "Job Description Keyword Extractor",
    summary:
      "Extracts and categorizes skills and requirements from job descriptions using spaCy, NLTK, and BERT.",
    category: "ai",
    year: 2024,
    domain: "NLP",
    repo: "https://github.com/sanketmuchhala/jobfit",
    stack: ["Python", "spaCy", "BERT", "FastAPI"],
    highlight:
      "Skill-relevance ranking that survives domain-specific terminology and contextual ambiguity.",
  },
  {
    id: "house-price-ml-pipeline",
    name: "House Price ML Pipeline",
    summary:
      "End-to-end real-estate price prediction: feature engineering, automated model selection, deployment automation.",
    category: "ai",
    year: 2025,
    domain: "ML engineering",
    repo: "https://github.com/sanketmuchhala/house-price-ml-pipeline",
    stack: ["Python", "Scikit-learn", "MLflow", "Docker"],
    highlight:
      "MLflow-tracked experiments and a containerized path from training to serving.",
  },
  {
    id: "regional-impact-of-patents",
    name: "Regional Impact of Patents",
    summary:
      "Patent-data analysis of regional innovation patterns and economic impact with BART-based classification.",
    category: "ai",
    year: 2023,
    domain: "Data science",
    repo: "https://github.com/sanketmuchhala/Project-Patent-Classification",
    stack: ["Python", "BART", "GeoPandas"],
    highlight:
      "Geospatial correlation of innovation output against economic indicators by region.",
  },
  {
    id: "game-analytics",
    name: "Live Chat and Gameplay Correlation",
    summary:
      "Research on how live-chat activity correlates with player performance across Valorant livestreams.",
    category: "ai",
    year: 2024,
    domain: "Data science",
    repo: "https://github.com/sanketmuchhala/game-analytics",
    stack: ["Python", "Pandas", "YouTube API"],
    highlight:
      "200+ hours of stream data: chat sentiment and volume against in-match outcomes.",
  },
  {
    id: "care-coordination",
    name: "Care Coordination Healthcare",
    summary:
      "Analysis of rural vs urban healthcare disparities: cost structures, availability, and Medicare payments.",
    category: "ai",
    year: 2024,
    domain: "Data science",
    repo: "https://github.com/sanketmuchhala/care-coordination",
    stack: ["Python", "Statistical Analysis", "Pandas"],
    highlight:
      "Disparity frameworks with significance testing across small-population regions.",
  },
  {
    id: "superstore-dashboard",
    name: "Superstore Sales Dashboard",
    summary:
      "Interactive R Shiny dashboard for Superstore sales with forecasting and drill-down visualizations.",
    category: "web",
    year: 2024,
    domain: "BI",
    live: "https://sanketmuchhala.shinyapps.io/project/",
    repo: "https://github.com/sanketmuchhala/Superstore-Sales-Management-Dashboard",
    stack: ["R", "Shiny", "Time Series"],
    highlight:
      "Time-series forecasting and multi-dimensional sales views in a single Shiny app.",
  },
  {
    id: "location-based-file-sharing",
    name: "Location-Based File Sharing",
    summary:
      "Proximity-based file exchange on AWS: files unlock only inside a geographic boundary.",
    category: "web",
    year: 2023,
    domain: "Cloud",
    live: "https://d3vjtmq7zqrgp7.cloudfront.net/",
    repo: "https://github.com/sanketmuchhala/ECC-LBFS",
    stack: ["AWS Lambda", "S3", "Leaflet.js"],
    highlight:
      "Geofenced access control with Lambda-backed delivery and a Leaflet picker.",
  },
  {
    id: "tallycart",
    name: "TallyCart",
    summary:
      "Native iOS grocery assistant that tracks per-item spending and learns buying patterns.",
    category: "web",
    year: 2026,
    domain: "iOS",
    repo: "https://github.com/sanketmuchhala/TallyCart",
    stack: ["Swift", "SwiftUI", "Core Data"],
    highlight:
      "Core Data-backed persistence with spending insights per item and per trip.",
  },
  {
    id: "ruthie-realty",
    name: "Ruthie Realty",
    summary:
      "Client real-estate site with listings, lead capture, and local-search SEO on a custom WordPress theme.",
    category: "web",
    year: 2025,
    domain: "Client work",
    live: "https://ruthierealty.com/",
    stack: ["WordPress", "PHP", "SEO"],
    highlight:
      "Property search, structured data, and page-speed work aimed at local rankings.",
  },
];

/** Products in active development, shown on the Building page. */
export const building: Project[] = [
  {
    id: "mattergraph",
    name: "MatterGraph",
    summary:
      "Legal-tech platform with an AI fact graph, contradiction detection, evidence tracking, and multi-agent client intake.",
    category: "ai",
    year: 2026,
    domain: "Legal tech",
    live: "https://getmattergraph.com",
    stack: ["Next.js", "TypeScript", "Multi-agent", "LLM"],
    highlight:
      "Turns a client's account into a sourced chronology. Every extracted event keeps a pointer to the sentence it came from, conflicts are surfaced as review items, and attorneys keep final judgment.",
  },
  {
    id: "merchant",
    name: "Merchant",
    summary:
      "An AI ticket agent that tracks and predicts resale prices, then helps you book at the right time and price.",
    category: "ai",
    year: 2025,
    domain: "Consumer",
    live: "https://merchantgo.com",
    stack: ["React", "TypeScript", "Node.js", "Python", "Swift", "PostgreSQL"],
    highlight:
      "Natural-language search compares listings across six major marketplaces, while price-history models forecast when to buy. Includes price-drop alerts, tracked events, iOS, and a human-confirmed checkout agent that stages purchases within your budget.",
  },
  {
    id: "language-lineage",
    name: "Language Lineage",
    summary:
      "Interactive Cytoscape.js graph of what programming languages, compilers, and runtimes are built in.",
    category: "web",
    year: 2026,
    domain: "Data viz",
    live: "https://www.languagelineage.org",
    repo: "https://github.com/sanketmuchhala/LanguageLineage",
    stack: ["React", "TypeScript", "Cytoscape.js", "Vite"],
    highlight:
      "Maps compiler bootstrapping chains, runtimes, and influence across 204 languages and 550 relationships, with cited and confidence-scored edges.",
  },
];

/** Building products plus the full archive index. */
export const allProjects: Project[] = [...building, ...projects];

/** Projects live on their own domains, shown on the Projects page's Sites tab. */
export const siteIds = ["language-lineage", "funny-news", "raichu", "kemlang", "one-router", "jobsboard"];
export const sites: Project[] = siteIds.flatMap((id) => allProjects.find((p) => p.id === id) ?? []);
/** Everything else, in the Projects tab's wave and list. */
export const openSourceProjects: Project[] = projects.filter((p) => !siteIds.includes(p.id));

/** Full archive of everything else lives on GitHub. */
export const projectsArchiveUrl = "https://github.com/sanketmuchhala?tab=repositories";
