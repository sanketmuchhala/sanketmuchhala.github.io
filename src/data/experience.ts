/**
 * Work and education, taken from the resume (public/resume/index.html).
 * IBM is left out while it is hidden on the resume.
 */
export type Track = "work" | "education";

export type TimelineEntry = {
  id: string;
  track: Track;
  /** Job title or degree. */
  title: string;
  org: string;
  place: string;
  /** "YYYY-MM", inclusive. */
  start: string;
  /** "YYYY-MM", inclusive; null while it is ongoing. */
  end: string | null;
  points: string[];
  stack?: string[];
};

export const timelineEntries: TimelineEntry[] = [
  {
    id: "btech",
    track: "education",
    title: "B.Tech, Information Technology",
    org: "Thakur College of Engineering and Technology",
    place: "India",
    start: "2018-08",
    end: "2022-05",
    points: ["Bachelor of Technology in Information Technology."],
  },
  {
    id: "ms",
    track: "education",
    title: "M.S., Data Science",
    org: "Indiana University Bloomington",
    place: "Bloomington, IN, USA",
    start: "2022-08",
    end: "2024-05",
    points: ["Master of Science in Data Science."],
  },
  {
    id: "iu-ra",
    track: "work",
    title: "Research Assistant, Generative AI",
    org: "Indiana University Bloomington",
    place: "Bloomington, IN, USA",
    start: "2023-12",
    end: "2024-05",
    points: [
      "Improved transcript accuracy by 18pp with a GPT-4 RAG pipeline on BigRed200, over 200+ hours of esports video.",
      "Built real-time LLM microservices for large-scale chat, cutting latency by 40%.",
      "Automated retraining pipelines with SLURM on HPC, saving 6 hours of manual ETL per match.",
      "Documented GenAI workflows adopted by two graduate cohorts for esports psychology research.",
    ],
    stack: ["GPT-4", "RAG", "LangChain", "Python", "SLURM", "HPC"],
  },
  {
    id: "progressive",
    track: "work",
    title: "AI Engineer",
    org: "Progressive Insurance",
    place: "Remote, USA",
    start: "2024-05",
    end: null,
    points: [
      "Built NLP workflows for claims data intake with Python and Azure ML, streamlining processing by 25%.",
      "Designed agentic AI workflows for claims document processing and decision support.",
      "Deployed GPT-4 summarization tools, cutting compliance and legal review cycles by 40%.",
      "Improved fraud detection precision by 22% with real-time anomaly models on SQL data streams.",
      "Built AWS MLOps pipelines (Step Functions, SQS) for monitoring and retraining, reducing drift incidents by 35%.",
      "Developed FastAPI APIs integrating LLM services into claims and legal platforms.",
      "Designed executive-facing Tableau dashboards for AI outputs, supporting underwriting and fraud strategy.",
      "Set up LLM governance: prompt logging, version control, and access auditing.",
    ],
    stack: ["Python", "Azure ML", "AWS", "FastAPI", "GPT-4", "SQL", "Tableau"],
  },
];
