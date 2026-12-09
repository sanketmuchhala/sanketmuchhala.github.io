export type WritingEntry = {
  slug: string;
  title: string;
  /** ISO date, YYYY-MM-DD. Displayed as YYYY-MM. */
  date: string;
  description: string;
  /** Internal path for posts hosted here, or an external URL. */
  href: string;
};

/** Newest first. Posts hosted on this site live in content/writing/<slug>.html. */
export const writing: WritingEntry[] = [
  {
    slug: "ai-vs-human-brain",
    title: "AI vs Human Brain",
    date: "2025-08-03",
    description:
      "What AI really is, how it works, and whether machines can truly think.",
    href: "/blogs/ai-vs-human-brain/",
  },
];
