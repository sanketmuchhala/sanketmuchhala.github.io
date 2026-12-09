export type Certification = {
  name: string;
  issuer: string;
  year: number;
  /** Public credential link, when one exists. */
  href?: string;
};

export const certifications: Certification[] = [
  {
    name: "CompTIA Security+",
    issuer: "CompTIA",
    year: 2026,
  },
  {
    name: "AWS Certified Machine Learning Engineer – Associate (MLA-C01)",
    issuer: "AWS",
    year: 2024,
    href: "https://www.credly.com/badges/8424e14a-fb0f-4af9-9707-9644f1c0d599/linked_in_profile",
  },
  {
    name: "Microsoft Certified: Azure AI Fundamentals (AI-900)",
    issuer: "Microsoft",
    year: 2024,
    href: "https://learn.microsoft.com/en-us/users/SANKETMUCHHALA-0655/achievements/XQ6FTGFY",
  },
  {
    name: "Databricks Generative AI Foundations",
    issuer: "Databricks",
    year: 2024,
    href: "https://credentials.databricks.com/38f5f364-567c-463a-9139-eaeda5eced80#acc.QbhpOWCx",
  },
  {
    name: "Google Data Analytics Professional Certificate",
    issuer: "Google",
    year: 2021,
    href: "http://coursera.org/account/accomplishments/professional-cert/V6G9C6ZEJHZF",
  },
];
