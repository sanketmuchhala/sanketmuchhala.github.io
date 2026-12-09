import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site-metadata";
import { CenteredPage } from "@/components/centered-page";
import { Section } from "@/components/section";
import { SpacesIndex } from "@/components/spaces-index";

export const metadata: Metadata = pageMetadata(
  "Interactive spaces · Sanket Muchhala",
  "Explore the interactive portfolio terminal, skills graph, and résumé.",
  "/spaces/",
);

export default function SpacesPage() {
  return (
    <CenteredPage>
      <Section id="spaces" title="Interactive spaces" level={1}>
        <SpacesIndex />
      </Section>
    </CenteredPage>
  );
}
