import { Intro } from "@/components/intro";
import { ProjectIndex } from "@/components/project-index";
import { Section } from "@/components/section";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-2xl space-y-20 px-6 py-16 sm:py-20">
      <Intro />
      <Section id="projects" title="Projects">
        <ProjectIndex />
      </Section>
    </main>
  );
}
