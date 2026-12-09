import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site-metadata";
import { CenteredPage } from "@/components/centered-page";
import { Section } from "@/components/section";
import { TerminalBox } from "@/components/terminal-box";

export const metadata: Metadata = pageMetadata(
  "Terminal · Sanket Muchhala",
  "Explore Sanket Muchhala’s projects and profile through a small interactive terminal.",
  "/terminal/",
);

export default function TerminalPage() {
  return (
    <CenteredPage>
      <Section id="terminal" title="Terminal" level={1}>
        <div className="flex flex-col sm:h-full">
          <p className="mb-5 mt-4 text-sm leading-6 text-secondary">
            A small command line for exploring the work behind this site.
          </p>
          <TerminalBox />
        </div>
      </Section>
    </CenteredPage>
  );
}
