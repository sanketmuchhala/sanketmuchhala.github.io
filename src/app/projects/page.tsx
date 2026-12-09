import type { Metadata } from "next";
import { CenteredPage } from "@/components/centered-page";
import { ProjectsView } from "@/components/projects-view";

export const metadata: Metadata = {
  title: "Projects · Sanket Muchhala",
  description:
    "Applied AI systems, agent workflows, developer tools, and web projects by Sanket Muchhala.",
  alternates: { canonical: "/projects/" },
};

export default function ProjectsPage() {
  return (
    <CenteredPage compact>
      <ProjectsView />
    </CenteredPage>
  );
}
