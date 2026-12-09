/** Lab buckets for the frontier compute chart. Safe to import from client code. */
export const LAB_TABS = ["all", "openai", "anthropic", "google", "deepseek", "qwen", "kimi"] as const;
export type LabTab = (typeof LAB_TABS)[number];
export type Lab = Exclude<LabTab, "all"> | "other";
export type Country = "US" | "CN";

export type FrontierModel = {
  id: string;
  name: string;
  lab: Lab;
  orgDisplay: string;
  /** YYYY-MM-DD */
  releaseDate: string;
  country: Country;
  flop: number | null;
  /** Reported training compute cost in 2023 USD, when Epoch has one. */
  trainingCostUsd: number | null;
  parameters: number | null;
  /** The value plotted on the log scale, in USD. */
  plotCostUsd: number;
  /** How plotCostUsd was found: reported, estimated from FLOP, or the lab's last known tier. */
  plotBasis: "reported" | "from_flop" | "tier";
  /** Live inference price in USD per 1M tokens (live launches only). */
  pricePer1M?: { prompt: number; completion: number };
  source: "epoch" | "live_launch";
};

export type FrontierSummary = {
  scalingPerYear: string;
  peakFlop: number;
  topRunCost: number;
  totalModels: number;
  lastSynced: string;
};

export type FrontierPayload = {
  summary: FrontierSummary;
  models: FrontierModel[];
  /** "live" when both feeds answered, "partial" if one did, "fallback" if neither. */
  status: "live" | "partial" | "fallback";
};

export const LAB_LABEL: Record<LabTab, string> = {
  all: "ALL",
  openai: "OPENAI",
  anthropic: "ANTHROPIC",
  google: "GOOGLE",
  deepseek: "DEEPSEEK",
  qwen: "QWEN",
  kimi: "KIMI",
};
