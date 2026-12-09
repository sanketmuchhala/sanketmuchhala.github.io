import type { Metadata } from "next";
import { pageMetadata, siteUrl } from "@/lib/site-metadata";
import { buildBreadcrumbJsonLd } from "@/lib/structured-data";
import { CenteredPage } from "@/components/centered-page";
import { JsonLd } from "@/components/json-ld";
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
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "Sanket Muchhala — Portfolio Terminal",
          url: `${siteUrl}/terminal/`,
          applicationCategory: "DeveloperApplication",
          operatingSystem: "Any",
          description:
            "An interactive terminal for exploring Sanket Muchhala's projects and profile.",
          author: { "@id": `${siteUrl}/#person` },
          isPartOf: { "@id": `${siteUrl}/#website` },
        }}
      />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Terminal", path: "/terminal/" },
        ])}
      />
    </CenteredPage>
  );
}
