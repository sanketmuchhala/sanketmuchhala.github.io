import type { Metadata } from "next";
import { CenteredPage } from "@/components/centered-page";
import { Section } from "@/components/section";
import { SpacesIndex } from "@/components/spaces-index";

export const metadata: Metadata = {
  title: "Interactive spaces · Sanket Muchhala",
  description:
    "Deeper standalone experiences: the terminal desktop, the skill graph, and the structured resume.",
  alternates: { canonical: "/spaces/" },
};

export default function SpacesPage() {
  return (
    <CenteredPage>
      <Section id="spaces" title="Interactive spaces" level={1}>
        <SpacesIndex />
      </Section>
    </CenteredPage>
  );
}
