import { CertificationList } from "@/components/certification-list";
import { Intro } from "@/components/intro";
import { ProjectIndex } from "@/components/project-index";
import { Section } from "@/components/section";
import { SpacesIndex } from "@/components/spaces-index";
import { WritingList } from "@/components/writing-list";

export default function Home() {
  return (
    <main id="main" tabIndex={-1} className="mx-auto w-full max-w-2xl outline-none space-y-20 px-6 py-16 sm:py-20">
      <Intro />
      <Section id="projects" title="Projects">
        <ProjectIndex />
      </Section>
      <Section id="spaces" title="Interactive spaces">
        <SpacesIndex />
      </Section>
      <Section id="writing" title="Writing">
        <WritingList />
      </Section>
      <Section id="certifications" title="Certifications">
        <CertificationList />
      </Section>
    </main>
  );
}
