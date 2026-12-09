import type { Metadata } from "next";
import { pageMetadata, siteUrl } from "@/lib/site-metadata";
import { buildBreadcrumbJsonLd, buildCollectionJsonLd } from "@/lib/structured-data";
import { CenteredPage } from "@/components/centered-page";
import { JsonLd } from "@/components/json-ld";
import { Section } from "@/components/section";
import { WritingList } from "@/components/writing-list";
import { writing } from "@/data/writing";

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
      <JsonLd
        data={buildCollectionJsonLd({
          name: "Writing",
          description: "Engineering notes and essays by Sanket Muchhala.",
          path: "/writing/",
          items: writing.map((entry) => ({
            "@type": "BlogPosting",
            headline: entry.title,
            description: entry.description,
            datePublished: entry.date,
            url: entry.href.startsWith("/")
              ? `${siteUrl}${entry.href}`
              : entry.href,
          })),
        })}
      />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Writing", path: "/writing/" },
        ])}
      />
    </CenteredPage>
  );
}
