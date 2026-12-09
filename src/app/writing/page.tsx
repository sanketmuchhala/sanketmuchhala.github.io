import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site-metadata";
import { CenteredPage } from "@/components/centered-page";
import { Section } from "@/components/section";
import { WritingList } from "@/components/writing-list";

export const metadata: Metadata = pageMetadata(
  "Writing · Sanket Muchhala",
  "Engineering notes and essays by Sanket Muchhala.",
  "/writing/",
);

export default function WritingPage() {
  return (
    <CenteredPage>
      <Section id="writing" title="Writing" level={1} center>
        <WritingList />
      </Section>
    </CenteredPage>
  );
}
