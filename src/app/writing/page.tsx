import type { Metadata } from "next";
import { CenteredPage } from "@/components/centered-page";
import { Section } from "@/components/section";
import { WritingList } from "@/components/writing-list";

export const metadata: Metadata = {
  title: "Writing · Sanket Muchhala",
  description: "Engineering notes and essays by Sanket Muchhala.",
  alternates: { canonical: "/writing/" },
};

export default function WritingPage() {
  return (
    <CenteredPage>
      <Section id="writing" title="Writing" level={1} center>
        <WritingList />
      </Section>
    </CenteredPage>
  );
}
