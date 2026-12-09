import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LegacyRedirect } from "@/components/legacy-redirect";
import { legacyProjectSlugs, legacyProjectTargets } from "@/data/legacy-routes";
import { projectCategories, projects, type Project } from "@/data/projects";
import { projectLoc } from "@/data/project-loc";
import { getProjectWriteUp } from "@/lib/project-content";
import { pageMetadata, siteUrl } from "@/lib/site-metadata";

/*
 * Two kinds of page share this route:
 * - /projects/<id>/ for every project: an indexable page with the full write-up.
 * - /projects/<NN-legacy-slug>/ from the previous site: a noindex redirect to
 *   the project's new page (or to Building / an external site).
 * Legacy slugs start with digits and project ids never do, so they cannot collide.
 */
export const dynamicParams = false;

const byId = new Map(projects.map((p) => [p.id, p]));

export function generateStaticParams() {
  const ids = projects.map((p) => p.id);
  const clash = ids.filter((id) => legacyProjectSlugs.includes(id));
  if (clash.length) throw new Error(`Project ids collide with legacy slugs: ${clash.join(", ")}`);
  return [...ids, ...legacyProjectSlugs].map((slug) => ({ slug }));
}

const pathOf = (p: Project) => `/projects/${p.id}/`;
const categoryLabel = (p: Project) => projectCategories.find((c) => c.id === p.category)?.label;

export async function generateMetadata({ params }: PageProps<"/projects/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const project = byId.get(slug);
  if (project) {
    return {
      ...pageMetadata(
        `${project.name} · ${project.domain} project · Sanket Muchhala`,
        `${project.summary} Built with ${project.stack.join(", ")}.`,
        pathOf(project),
      ),
      robots: { index: true, follow: true },
    };
  }
  const target = legacyProjectTargets[slug] ?? "/projects/";
  return {
    title: "Moved · Sanket Muchhala",
    alternates: { canonical: target.split("#")[0] },
    robots: { index: false, follow: true },
  };
}

export default async function ProjectPage({ params }: PageProps<"/projects/[slug]">) {
  const { slug } = await params;
  const project = byId.get(slug);
  if (!project) {
    const target = legacyProjectTargets[slug];
    if (!target) notFound();
    return <LegacyRedirect to={target} />;
  }

  const writeUp = await getProjectWriteUp(project.id, project.name);
  const loc = projectLoc[project.id];
  const languages = loc ? Object.entries(loc.languages).sort((a, b) => b[1] - a[1]) : [];
  const index = projects.indexOf(project);
  const prev = projects[index - 1];
  const next = projects[index + 1];
  const url = `${siteUrl}${pathOf(project)}`;

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "SoftwareSourceCode",
    name: project.name,
    description: project.summary,
    abstract: project.highlight,
    url,
    mainEntityOfPage: url,
    ...(project.repo ? { codeRepository: project.repo } : {}),
    ...(project.year ? { dateCreated: String(project.year) } : {}),
    ...(languages.length ? { programmingLanguage: languages.map(([name]) => name) } : {}),
    keywords: [project.domain, ...project.stack].join(", "),
    author: { "@id": `${siteUrl}/#person` },
  };

  const facts: [string, string][] = [
    ...(project.year ? [["Year", String(project.year)] as [string, string]] : []),
    ["Domain", project.domain],
    ...(categoryLabel(project) ? [["Category", categoryLabel(project)!] as [string, string]] : []),
    ...(project.team ? [["Team", "Team project"] as [string, string]] : []),
  ];

  return (
    <main id="main" tabIndex={-1} className="mx-auto w-full max-w-3xl px-6 py-16 outline-none sm:py-20">
      <article>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
        />
        <header className="space-y-3 border-b border-border pb-6">
          <Link href="/projects/" className="font-mono text-xs text-muted transition-colors hover:text-primary">
            ← Projects
          </Link>
          <h1 className="text-2xl font-medium tracking-tight text-primary">{project.name}</h1>
          <p className="text-[15px] leading-7 text-secondary">{project.summary}</p>
        </header>

        <section aria-label="Project details" className="grid gap-6 border-b border-border py-6 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <div className="space-y-4">
            <p className="text-sm leading-6 text-secondary">{project.highlight}</p>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 font-mono text-xs">
              {facts.map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="uppercase tracking-widest text-muted">{k}</dt>
                  <dd className="text-secondary">{v}</dd>
                </div>
              ))}
            </dl>
            <ul className="flex flex-wrap gap-1" aria-label="Built with">
              {project.stack.map((s) => (
                <li key={s} className="rounded border border-border px-1.5 py-0.5 font-mono text-[10px] text-secondary">
                  {s}
                </li>
              ))}
            </ul>
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
              {project.live ? (
                <li>
                  <ExternalLink href={project.live}>Live site</ExternalLink>
                </li>
              ) : null}
              {project.liveExtra?.map((l) => (
                <li key={l.href}>
                  <ExternalLink href={l.href}>{l.label}</ExternalLink>
                </li>
              ))}
              {project.repo ? (
                <li>
                  <ExternalLink href={project.repo}>Source on GitHub</ExternalLink>
                </li>
              ) : (
                <li className="text-xs text-muted">Private repository</li>
              )}
            </ul>
          </div>

          <div className="sm:border-l sm:border-border sm:pl-6">
            <p className="font-mono text-[10px] uppercase tracking-widest text-muted">Lines of code</p>
            {loc ? (
              <>
                <p className="mt-0.5 text-2xl font-semibold tracking-tight text-primary">
                  {loc.loc.toLocaleString("en-US")}
                </p>
                <ul className="mt-2 space-y-0.5 font-mono text-[11px] text-secondary">
                  {languages.slice(0, 6).map(([name, lines]) => (
                    <li key={name} className="flex justify-between gap-3">
                      <span>{name}</span>
                      <span className="tabular-nums text-muted">{lines.toLocaleString("en-US")}</span>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="mt-1 text-sm text-secondary">Not counted</p>
            )}
          </div>
        </section>

        {writeUp ? (
          <div
            className="prose-post pt-8 [&_a]:text-primary [&_a]:underline [&_a]:decoration-border [&_a]:underline-offset-4 [&_code]:font-mono [&_code]:text-[0.9em] [&_code]:text-primary [&_h3]:mt-8 [&_h3]:font-medium [&_h3]:text-primary [&_h4]:mt-6 [&_h4]:text-sm [&_h4]:font-medium [&_h4]:text-primary [&_li>ol]:mt-1 [&_li>ul]:mt-1 [&_pre]:overflow-x-auto [&_pre]:rounded-md [&_pre]:border [&_pre]:border-border [&_pre]:bg-surface [&_pre]:p-4 [&_pre]:text-[13px] [&_pre]:leading-6"
            dangerouslySetInnerHTML={{ __html: writeUp.html }}
          />
        ) : null}

        <nav aria-label="More projects" className="mt-12 flex justify-between gap-4 border-t border-border pt-6 font-mono text-xs">
          {prev ? (
            <Link href={pathOf(prev)} className="text-muted transition-colors hover:text-primary">
              ← {prev.name}
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link href={pathOf(next)} className="text-right text-muted transition-colors hover:text-primary">
              {next.name} →
            </Link>
          ) : null}
        </nav>
      </article>
    </main>
  );
}

function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-primary underline decoration-border underline-offset-4 transition-colors hover:decoration-secondary"
    >
      {children}
    </a>
  );
}
