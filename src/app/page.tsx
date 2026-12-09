import Link from "next/link";
import { CenteredPage } from "@/components/centered-page";
import { Intro } from "@/components/intro";
import { timelineEntries } from "@/data/experience";
import { profile } from "@/data/profile";
import { building, projects } from "@/data/projects";
import { getFrontierData } from "@/lib/frontier";

export default async function Home() {
  // Fetched at build time; the scheduled deploy keeps it fresh.
  const frontier = await getFrontierData();
  return (
    <CenteredPage center>
      <Intro frontier={frontier} />
      <AboutIndex />
    </CenteredPage>
  );
}

/**
 * The facts the old homepage carried (role, employer, education, what's being
 * built, where everything lives), as plain HTML for screen readers, crawlers,
 * and assistants that don't run scripts. The visible page stays minimal; this
 * is also what a screen reader user hears after the intro.
 */
function AboutIndex() {
  const work = timelineEntries.filter((e) => e.track === "work");
  const education = timelineEntries.filter((e) => e.track === "education");
  const current = work.find((e) => e.end === null);
  const year = (ym: string | null) => (ym ? ym.slice(0, 4) : "present");

  return (
    <section aria-labelledby="about-heading" className="sr-only">
      <h2 id="about-heading">About {profile.name}</h2>
      <p>
        {profile.name} is an {profile.role} based in {profile.location}
        {current ? `, currently ${current.title} at ${current.org}` : ""}. Focus: applied AI systems, LLM
        and agent workflows, decision pipelines, and the practical tools around them.
      </p>

      <h3>Experience</h3>
      <ul>
        {work.map((e) => (
          <li key={e.id}>
            {e.title}, {e.org} ({e.place}), {year(e.start)}–{year(e.end)}
          </li>
        ))}
      </ul>

      <h3>Education</h3>
      <ul>
        {education.map((e) => (
          <li key={e.id}>
            {e.title}, {e.org} ({e.place}), {year(e.start)}–{year(e.end)}
          </li>
        ))}
      </ul>

      <h3>Building now</h3>
      <ul>
        {building.map((p) => (
          <li key={p.id}>
            <Link href={`/building/#${p.id}`}>{p.name}</Link>: {p.summary}
          </li>
        ))}
      </ul>

      <h3>Projects</h3>
      <ul>
        {projects.map((p) => (
          <li key={p.id}>
            <Link href={`/projects/${p.id}/`}>{p.name}</Link>: {p.summary}
          </li>
        ))}
      </ul>

      <h3>Elsewhere</h3>
      <ul>
        <li>
          <Link href="/experience/">Experience and education timeline</Link>
        </li>
        <li>
          <Link href="/writing/">Writing</Link>
        </li>
        <li>
          <Link href="/skill-map/">Skill map</Link>
        </li>
        <li>
          <a href={profile.links.resume}>Resume</a>
        </li>
        <li>
          <a href={profile.links.github}>GitHub</a>
        </li>
        <li>
          <a href={profile.links.linkedin}>LinkedIn</a>
        </li>
      </ul>
    </section>
  );
}
