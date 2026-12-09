import type { Metadata } from "next";
import { CenteredPage } from "@/components/centered-page";
import { ProjectIndex } from "@/components/project-index";
import { Section } from "@/components/section";

export const metadata: Metadata = {
  title: "Projects · Sanket Muchhala",
  description: "Applied AI systems, agent workflows, developer tools, and web projects by Sanket Muchhala.",
  alternates: { canonical: "/projects/" },
};

export default function ProjectsPage() {
  return (
    <CenteredPage>
      <Section id="projects" title="Projects" level={1}>
        <ProjectIndex />
      </Section>
    </CenteredPage>
  );
}
