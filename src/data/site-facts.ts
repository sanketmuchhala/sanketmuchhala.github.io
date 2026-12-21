/**
 * Each live site's headline number, in its own units. Read from public
 * sources on the date below: jobsboard.dev/v1/jobs.json (meta.total_matching),
 * funnynews.club/api/stories (distinct sources in the latest 100), npm and
 * pypistats download counts for the last 30 days, and the project write-ups.
 */
export type SiteFact = { value: string; unit: string; detail: string };

export const siteFactsAsOf = "2026-12-21";

export const siteFacts: Record<string, SiteFact> = {
  "language-lineage": { value: "204", unit: "languages", detail: "550 cited relationships" },
  "funny-news": { value: "33", unit: "sources", detail: "in the latest 100 stories" },
  raichu: { value: "8×8", unit: "board", detail: "minimax AI or online play" },
  kemlang: { value: "114", unit: "downloads / mo", detail: "npm + PyPI" },
  "one-router": { value: "89", unit: "downloads / mo", detail: "npm" },
  jobsboard: { value: "14,194", unit: "live roles", detail: "refreshed hourly" },
};
