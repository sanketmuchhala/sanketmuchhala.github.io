import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site-metadata";
import { CenteredPage } from "@/components/centered-page";
import { ProjectsView } from "@/components/projects-view";

export const metadata: Metadata = pageMetadata(
  "Projects · Sanket Muchhala",
  "Applied AI systems, agent workflows, developer tools, and web projects by Sanket Muchhala.",
  "/projects/",
);

export default function ProjectsPage() {
  return (
    <CenteredPage>
      <ProjectsView />
    </CenteredPage>
  );
}
