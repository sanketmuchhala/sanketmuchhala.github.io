import { readFileSync } from "node:fs";
import path from "node:path";
import { profile } from "@/data/profile";
import { certifications } from "@/data/certifications";
import { timelineEntries } from "@/data/experience";
import { building, projects, type Project } from "@/data/projects";
import { siteDescription, siteUrl, socialImage } from "@/lib/site-metadata";

type JsonLdNode = Record<string, unknown>;

const personId = `${siteUrl}/#person`;
const websiteId = `${siteUrl}/#website`;

const absolute = (pathname: string) =>
  `${siteUrl}${pathname.startsWith("/") ? pathname : `/${pathname}`}`;

/**
 * Skills for `Person.knowsAbout`: capability nodes plus core-tier
 * technologies from the generated skill map, deduplicated. Falls back to a
 * small static list if the generated file is missing at build time.
 */
function loadKnowsAbout(): string[] {
  try {
    const raw = readFileSync(
      path.join(process.cwd(), "skill-map", "data.generated.json"),
      "utf8",
    );
    const data = JSON.parse(raw) as {
      nodes?: { type?: string; name?: string; tier?: string }[];
    };
    const names = new Set<string>();
    for (const node of data.nodes ?? []) {
      if (node.type === "capability" && node.name) names.add(node.name);
      if (node.type === "technology" && node.tier === "core" && node.name) {
        names.add(node.name);
      }
    }
    return [...names].sort();
  } catch {
    return [
      "Agent Orchestration",
      "LLM Applications",
      "MLOps",
      "NLP",
      "Python",
      "Retrieval-Augmented Generation",
    ];
  }
}

/** Site-wide graph: Person + WebSite + ProfilePage, linked by @id. */
export function buildRootGraphJsonLd(): JsonLdNode {
  const education = timelineEntries.filter((e) => e.track === "education");
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        "@id": personId,
        name: profile.name,
        alternateName: "Sanket",
        jobTitle: "AI/ML Engineer",
        description: siteDescription,
        url: `${siteUrl}/`,
        image: `${siteUrl}${socialImage.url}`,
        email: `mailto:${profile.email}`,
        homeLocation: {
          "@type": "Place",
          address: {
            "@type": "PostalAddress",
            addressLocality: "New York",
            addressRegion: "NY",
            addressCountry: "US",
          },
        },
        worksFor: { "@type": "Organization", name: "Progressive Insurance" },
        alumniOf: education.map((e) => ({
          "@type": "EducationalOrganization",
          name: e.org,
        })),
        knowsAbout: loadKnowsAbout(),
        hasCredential: certifications.map((cert) => ({
          "@type": "EducationalOccupationalCredential",
          name: cert.name,
          credentialCategory: "certification",
          recognizedBy: { "@type": "Organization", name: cert.issuer },
          ...(cert.href ? { url: cert.href } : {}),
        })),
        sameAs: [
          profile.links.github,
          profile.links.linkedin,
          "https://twitter.com/sanketmuchhala",
        ],
      },
      {
        "@type": "WebSite",
        "@id": websiteId,
        name: profile.name,
        url: `${siteUrl}/`,
        description: siteDescription,
        publisher: { "@id": personId },
        inLanguage: "en-US",
      },
      {
        "@type": "ProfilePage",
        "@id": `${siteUrl}/#profilepage`,
        url: `${siteUrl}/`,
        mainEntity: { "@id": personId },
        isPartOf: { "@id": websiteId },
      },
    ],
  };
}

export type BreadcrumbItem = { name: string; path: string };

export function buildBreadcrumbJsonLd(items: BreadcrumbItem[]): JsonLdNode {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absolute(item.path),
    })),
  };
}

/**
 * CollectionPage + ItemList. `items` are pre-built nodes (SoftwareApplication,
 * BlogPosting, EducationalOccupationalCredential, …) so each collection page
 * controls its own entry shape.
 */
export function buildCollectionJsonLd({
  name,
  description,
  path,
  items,
}: {
  name: string;
  description: string;
  path: string;
  items: JsonLdNode[];
}): JsonLdNode {
  const pageId = `${absolute(path)}#collection`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": pageId,
        name,
        description,
        url: absolute(path),
        isPartOf: { "@id": websiteId },
        mainEntity: { "@id": `${pageId}-list` },
      },
      {
        "@type": "ItemList",
        "@id": `${pageId}-list`,
        itemListElement: items.map((item, index) => ({
          "@type": "ListItem",
          position: index + 1,
          item,
        })),
      },
    ],
  };
}

/** Project/archive entry as SoftwareSourceCode, linked to the site Person. */
export function buildProjectJsonLd(project: Project): JsonLdNode {
  return {
    "@type": "SoftwareSourceCode",
    name: project.name,
    description: project.summary,
    author: { "@id": personId },
    programmingLanguage: project.stack,
    applicationCategory: project.domain,
    ...(project.repo ? { codeRepository: project.repo } : {}),
    url: project.live ?? project.repo ?? `${siteUrl}/projects/${project.id}/`,
    ...(project.year ? { dateCreated: `${project.year}` } : {}),
  };
}

const buildingNames = building.map((p) => p.name).join(", ");
const shippedNames = projects.slice(0, 3).map((p) => p.name).join(", ");
const certNames = certifications.map((c) => c.name).join("; ");

/** High-signal questions a recruiter or an AI search engine actually asks. */
export function buildFaqJsonLd(): JsonLdNode {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "Who is Sanket Muchhala?",
        acceptedAnswer: {
          "@type": "Answer",
          text: `${profile.name} is an ${profile.role} based in ${profile.location}. ${profile.intro.map((line) => line.replace(/\*/g, "")).join(" ")}`,
        },
      },
      {
        "@type": "Question",
        name: "What is Sanket Muchhala's current role and focus?",
        acceptedAnswer: {
          "@type": "Answer",
          text: `He is an AI Engineer at Progressive Insurance, building NLP and agentic AI workflows for claims document processing, decision support, fraud detection, and LLM governance.`,
        },
      },
      {
        "@type": "Question",
        name: "What AI/ML systems has Sanket Muchhala built?",
        acceptedAnswer: {
          "@type": "Answer",
          text: `Active builds include ${buildingNames}. Shipped systems include ${shippedNames} and 30+ more projects spanning LLM routing, multi-agent simulation, RAG pipelines, and developer tools.`,
        },
      },
      {
        "@type": "Question",
        name: "What is Sanket Muchhala's education and certifications?",
        acceptedAnswer: {
          "@type": "Answer",
          text: `M.S. in Data Science from Indiana University Bloomington and a B.Tech in Information Technology from Thakur College of Engineering and Technology. Certifications: ${certNames}.`,
        },
      },
      {
        "@type": "Question",
        name: "How can I contact Sanket Muchhala?",
        acceptedAnswer: {
          "@type": "Answer",
          text: `Email ${profile.email}, or reach out via LinkedIn (${profile.links.linkedin}) and GitHub (${profile.links.github}).`,
        },
      },
    ],
  };
}
