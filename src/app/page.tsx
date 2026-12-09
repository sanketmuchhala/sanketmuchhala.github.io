import { CertificationList } from "@/components/certification-list";
import { Intro } from "@/components/intro";
import { ProjectIndex } from "@/components/project-index";
import { Section } from "@/components/section";
import { SpacesIndex } from "@/components/spaces-index";
import { WritingList } from "@/components/writing-list";

export default function Home() {
  return (
    <main id="main" tabIndex={-1} className="mx-auto w-full max-w-3xl outline-none space-y-20 px-6 py-16 sm:py-20">
      <Intro />
      <Section id="projects" index={1} title="Projects">
        <ProjectIndex />
      </Section>
      <Section id="spaces" index={2} title="Interactive spaces">
        <SpacesIndex />
      </Section>
      <Section id="writing" index={3} title="Writing">
        <WritingList />
      </Section>
      <Section id="certifications" index={4} title="Certifications">
        <CertificationList />
      </Section>
    </main>
  );
}
