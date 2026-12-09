export type ProjectCategory = "ai" | "tools" | "web" | "data";

export const projectCategories: { id: ProjectCategory | "all"; label: string }[] =
  [
    { id: "all", label: "All" },
    { id: "ai", label: "AI / ML" },
    { id: "tools", label: "Tools & Languages" },
    { id: "web", label: "Web & Apps" },
    { id: "data", label: "Data & Analytics" },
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
  /** Built with a team; the line count covers the whole repository. */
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
    repo: "https://github.com/sanketmuchhala/Gujju.py",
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
    id: "terminal",
    name: "Terminal Portfolio",
    summary:
      "This portfolio reimagined as a macOS-style desktop, with a working terminal where projects are directories.",
    category: "web",
    year: 2026,
    domain: "Portfolio",
    live: "https://terminal.sanketmuchhala.com",
    stack: ["TypeScript", "Vite", "Playwright"],
    highlight:
      "Finder, Spotlight-style search, a Dock, and a guided tour over the same verified project data as this site. Repository is private.",
  },
  {
    id: "claudos",
    name: "ClaudOS",
    summary: "A macOS desktop simulator in the browser, with windows, a dock, Finder, and system apps.",
    category: "web",
    year: 2026,
    domain: "UI",
    live: "https://sanketmuchhala.com/claudos/",
    repo: "https://github.com/sanketmuchhala/claudos",
    stack: ["JavaScript", "CSS"],
    highlight:
      "Window management, a dock, Finder, and system apps written in plain JavaScript with no framework.",
  },
  {
    id: "ai-slop-detector",
    name: "AI Slop Detector",
    summary: "Binary classifier that scores whether text was written by AI or a person.",
    category: "ai",
    year: 2026,
    domain: "NLP",
    repo: "https://github.com/sanketmuchhala/ai-slop-detector-model",
    stack: ["Python", "Transformers", "ONNX"],
    highlight:
      "Outputs calibrated probabilities, is benchmarked against RAID, and exports a checkpoint a separate browser extension uses to flag AI-written posts.",
  },
  {
    id: "linkedin-connections",
    name: "LinkedIn Network Intelligence",
    summary:
      "Local-first dashboard that turns a LinkedIn connections export into a prioritized outreach list.",
    category: "tools",
    year: 2026,
    domain: "Job search",
    repo: "https://github.com/sanketmuchhala/Linkedin-Connections",
    stack: ["Python", "TypeScript"],
    highlight:
      "Scores, classifies, and ranks your network for a job hunt entirely on your machine, with no external APIs.",
  },
  {
    id: "tallycart",
    name: "TallyCart",
    summary: "Single-screen iOS app that tracks a shopping trip's subtotal, tax, and total as you shop.",
    category: "web",
    year: 2026,
    domain: "iOS",
    repo: "https://github.com/sanketmuchhala/TallyCart",
    stack: ["Swift", "SwiftUI"],
    highlight: "A native SwiftUI app built to feel finished: clear hierarchy and real-time totals.",
  },
  {
    id: "mirofish-api-server",
    name: "MiroFish API Server",
    summary: "The MiroFish swarm-simulation engine exposed as a deployable prediction API.",
    category: "ai",
    year: 2026,
    domain: "API",
    repo: "https://github.com/sanketmuchhala/mirofish-api-server",
    stack: ["Python", "FastAPI", "Docker", "Railway"],
    highlight: "Wraps multi-agent swarm simulations behind a Railway-ready HTTP endpoint.",
  },
  {
    id: "agentic-system-patterns",
    name: "Agentic System Patterns",
    summary:
      "Reference implementation for production agents that separates reasoning from tool execution and state.",
    category: "ai",
    year: 2026,
    domain: "Agents",
    repo: "https://github.com/sanketmuchhala/agentic-system-patterns",
    stack: ["Python", "GraphRAG", "Mermaid"],
    highlight:
      "Keeps LLM orchestration isolated from state, adds persistent graph memory, and documents each architecture decision.",
  },
  {
    id: "get-to-know-me-bot",
    name: "Get to Know Me Bot",
    summary: "Resume-grounded RAG chatbot that answers questions about my background and experience.",
    category: "ai",
    year: 2026,
    domain: "RAG",
    repo: "https://github.com/sanketmuchhala/get-to-know-me-bot",
    stack: ["Python", "LangChain", "ChromaDB", "Gemini", "Streamlit"],
    highlight: "Multi-turn chat with memory, answering only from the resume it retrieves against.",
  },
  {
    id: "ruthie-realty",
    name: "Ruthie Realty",
    summary: "Custom WordPress theme and real-estate site built for a private client.",
    category: "web",
    year: 2025,
    domain: "Client work",
    live: "https://ruthierealty.com/",
    stack: ["WordPress", "PHP", "CSS"],
    highlight:
      "A property-listing post type, a location taxonomy, and a responsive theme. Repository is private.",
  },
  {
    id: "application-agent",
    name: "Application Agent",
    summary: "Job-application agent that reads web forms, matches fields to your profile, and drafts answers.",
    category: "ai",
    year: 2025,
    domain: "Automation",
    repo: "https://github.com/sanketmuchhala/ApplicationAgent",
    stack: ["Python", "DeepSeek", "Browser extension"],
    highlight:
      "Semantic field matching and contextual answers through a browser extension, at a fraction of a cent per application.",
  },
  {
    id: "resume-customizer",
    name: "AI Resume Customizer",
    summary: "Tailors a resume to a job posting with Gemini and exports a clean PDF, all client-side.",
    category: "ai",
    year: 2025,
    domain: "Job search",
    live: "https://sanketmuchhala.com/Customize-Resume/",
    repo: "https://github.com/sanketmuchhala/Customize-Resume",
    stack: ["JavaScript", "Gemini API", "PDF"],
    highlight:
      "Multi-step customization with specialized prompts, resume parsing, and PDF generation that runs entirely in the browser.",
  },
  {
    id: "house-price-pipeline",
    name: "House Price ML Pipeline",
    summary: "End-to-end pipeline that predicts California house prices, from ingestion to a web app.",
    category: "ai",
    year: 2025,
    domain: "ML",
    repo: "https://github.com/sanketmuchhala/house-price-ml-pipeline",
    stack: ["Python", "scikit-learn", "Streamlit"],
    highlight:
      "Feature engineering, hyperparameter tuning, model evaluation, and a Streamlit front end in one reproducible pipeline.",
  },
  {
    id: "ai-study-buddy",
    name: "AI Study Buddy",
    summary:
      "Study companion with AI chat, interview prep from your resume, spaced-repetition flashcards, and a Pomodoro timer.",
    category: "ai",
    year: 2025,
    domain: "Education",
    repo: "https://github.com/sanketmuchhala/AIStudyBuddy",
    stack: ["Next.js", "TypeScript", "DeepSeek"],
    highlight: "Streaming DeepSeek chat, resume parsing for interview questions, and spaced-repetition review.",
  },
  {
    id: "system-design-generator",
    name: "AI System Design Generator",
    summary: "Turns a plain-language system description into an editable Mermaid architecture diagram.",
    category: "ai",
    year: 2025,
    domain: "Diagrams",
    live: "https://sanketmuchhala.com/AI-System-Design-Generator/",
    repo: "https://github.com/sanketmuchhala/AI-System-Design-Generator",
    stack: ["TypeScript", "Gemini API", "Mermaid.js"],
    highlight: "Gemini writes the Mermaid code; you edit it live beside the rendered diagram.",
  },
  {
    id: "linkedin-assistant",
    name: "LinkedIn Assistant",
    summary: "Connection manager that drafts personalized notes and tracks outreach on a kanban pipeline.",
    category: "tools",
    year: 2025,
    domain: "Job search",
    repo: "https://github.com/sanketmuchhala/Linkedin-Assistant",
    stack: ["TypeScript", "LLM"],
    highlight:
      "Generates connection notes and follow-up messages within LinkedIn's length limits and tracks each contact's stage.",
  },
  {
    id: "filechat-ai",
    name: "FileChat AI",
    summary: "Streamlit RAG chatbot for asking questions about your own uploaded documents.",
    category: "ai",
    year: 2025,
    domain: "RAG",
    repo: "https://github.com/sanketmuchhala/FileChatAI",
    stack: ["Python", "Streamlit", "DeepSeek", "Gemini embeddings"],
    highlight: "Upload documents, embed them with Gemini, and chat over them with DeepSeek.",
  },
  {
    id: "rag-chatbot",
    name: "RAG Notebooks",
    summary: "Jupyter experiments in retrieval-augmented generation: talk to a PDF, talk to a CSV.",
    category: "ai",
    year: 2025,
    domain: "RAG",
    repo: "https://github.com/sanketmuchhala/RAG-Chatbot-Jupyter",
    stack: ["Python", "LangChain", "DeepSeek-R1", "Jupyter"],
    highlight: "A learning sandbox for RAG pipelines, including a small data-analyst agent over CSV files.",
  },
  {
    id: "jobfit",
    name: "JobFit",
    summary: "Extracts the technical keywords from a job description to help tailor a resume.",
    category: "ai",
    year: 2024,
    domain: "NLP",
    repo: "https://github.com/sanketmuchhala/jobfit",
    stack: ["Python", "spaCy", "Transformers"],
    highlight: "Combines spaCy part-of-speech tagging with a pre-trained transformer for named-entity recognition.",
  },
  {
    id: "care-coordination",
    name: "Care Coordination",
    summary: "Analysis of rural and urban healthcare gaps in cost, availability, and Medicare payments.",
    category: "data",
    year: 2024,
    domain: "Healthcare",
    repo: "https://github.com/sanketmuchhala/Care-Coordination",
    team: true,
    stack: ["Python", "Pandas", "Seaborn", "Jupyter"],
    highlight: "Team project comparing cost structures and Medicare payment differences across U.S. regions.",
  },
  {
    id: "game-analytics",
    name: "Chat and Gameplay Correlation",
    summary: "Study of how live-chat activity tracks player performance in Valorant livestreams.",
    category: "data",
    year: 2024,
    domain: "Research",
    repo: "https://github.com/sanketmuchhala/Game-analytics",
    stack: ["Python", "Pandas", "YouTube API", "Jupyter"],
    highlight: "Collects YouTube livestream chat and lines it up against in-game moments to look for patterns.",
  },
  {
    id: "superstore-dashboard",
    name: "Superstore Sales Dashboard",
    summary: "R Shiny dashboard for retail sales analysis with time-series forecasting.",
    category: "data",
    year: 2024,
    domain: "BI",
    live: "https://sanketmuchhala.shinyapps.io/project/",
    repo: "https://github.com/sanketmuchhala/Superstore-Sales-Management-Dashboard",
    team: true,
    stack: ["R", "Shiny", "Forecasting"],
    highlight: "Team project with interactive sales breakdowns and forecasts, deployed on shinyapps.io.",
  },
  {
    id: "ecc-lbfs",
    name: "Location-Based File Sharing",
    summary: "Files that can only be opened inside a chosen geographic area, built on AWS.",
    category: "web",
    year: 2023,
    domain: "Cloud",
    live: "https://d3vjtmq7zqrgp7.cloudfront.net/",
    repo: "https://github.com/sanketmuchhala/ECC-LBFS",
    stack: ["AWS Lambda", "S3", "CloudFront", "Leaflet.js"],
    highlight: "Proximity-gated sharing on serverless AWS, with a Leaflet map to set where a file can be read.",
  },
  {
    id: "patent-classification",
    name: "Regional Impact of Patents",
    summary: "Classifies patents and maps regional innovation patterns with a BART model.",
    category: "data",
    year: 2023,
    domain: "Research",
    repo: "https://github.com/sanketmuchhala/Project-Patent-Classification",
    stack: ["Python", "BART", "GeoPandas"],
    highlight: "Zero-shot patent classification joined with geography to compare innovation across regions.",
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
      "Compares ticket prices across resale marketplaces and shows what's playing near you tonight.",
    category: "web",
    domain: "Consumer",
    live: "https://merchantgo.com",
    stack: ["Web", "iOS"],
    highlight:
      "Section-level price comparison, price trends, and alerts that check every seller every 15 minutes and notify once when a seat drops below your price.",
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

/** Every project on the site, for search and legacy links. */
export const allProjects: Project[] = [...building, ...projects];

/** Full archive of everything else lives on GitHub. */
export const projectsArchiveUrl = "https://github.com/sanketmuchhala?tab=repositories";
