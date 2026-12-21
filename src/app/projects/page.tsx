import type { Metadata } from "next";
import Link from "next/link";
import { pageMetadata, siteUrl } from "@/lib/site-metadata";
import {
  buildBreadcrumbJsonLd,
  buildCollectionJsonLd,
  buildProjectJsonLd,
} from "@/lib/structured-data";
import { CenteredPage } from "@/components/centered-page";
import { JsonLd } from "@/components/json-ld";
import { ProjectsView } from "@/components/projects-view";
import { openSourceProjects, projectCategories, projects, sites } from "@/data/projects";

export const metadata: Metadata = pageMetadata(
  "Projects · Sanket Muchhala",
  "Applied AI systems, agent workflows, developer tools, and web projects by Sanket Muchhala.",
  "/projects/",
);

export default function ProjectsPage() {
  return (
    <CenteredPage>
      <ProjectsView sites={sites} items={openSourceProjects} />
      <ProjectDirectory />
      <JsonLd
        data={buildCollectionJsonLd({
          name: "Projects",
          description:
            "Applied AI systems, agent workflows, developer tools, and web projects by Sanket Muchhala.",
          path: "/projects/",
          items: projects.map((p) => ({
            ...buildProjectJsonLd(p),
            url: `${siteUrl}/projects/${p.id}/`,
          })),
        })}
      />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Projects", path: "/projects/" },
        ])}
      />
    </CenteredPage>
  );
}

/**
 * Every project with a link to its own page, in the initial HTML. The wave
 * and list views render in the browser; this is the version crawlers,
 * assistants without scripts, and screen readers get.
 */
function ProjectDirectory() {
  return (
    <nav aria-labelledby="project-directory-heading" className="sr-only">
      <h2 id="project-directory-heading">All projects</h2>
      {projectCategories
        .filter((c) => c.id !== "all")
        .map((category) => (
          <section key={category.id} aria-labelledby={`dir-${category.id}`}>
            <h3 id={`dir-${category.id}`}>{category.label}</h3>
            <ul>
              {projects
                .filter((p) => p.category === category.id)
                .map((p) => (
                  <li key={p.id}>
                    <Link href={`/projects/${p.id}/`}>{p.name}</Link>
                    {p.year ? ` (${p.year})` : ""} — {p.domain}. {p.summary} Built with {p.stack.join(", ")}.
                  </li>
                ))}
            </ul>
          </section>
        ))}
    </nav>
  );
}
