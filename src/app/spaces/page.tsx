import type { Metadata } from "next";
import { pageMetadata, siteUrl } from "@/lib/site-metadata";
import {
  buildBreadcrumbJsonLd,
  buildCollectionJsonLd,
  buildFaqJsonLd,
} from "@/lib/structured-data";
import { CenteredPage } from "@/components/centered-page";
import { JsonLd } from "@/components/json-ld";
import { Section } from "@/components/section";
import { SpacesIndex } from "@/components/spaces-index";
import { spaces } from "@/data/profile";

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
      <JsonLd
        data={buildCollectionJsonLd({
          name: "Interactive spaces",
          description: "Interactive corners of Sanket Muchhala's portfolio.",
          path: "/spaces/",
          items: spaces.map((space) => ({
            "@type": "WebPage",
            name: space.address,
            description: space.description,
            url: space.href.startsWith("/")
              ? `${siteUrl}${space.href}`
              : space.href,
          })),
        })}
      />
      <JsonLd data={buildFaqJsonLd()} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Interactive spaces", path: "/spaces/" },
        ])}
      />
    </CenteredPage>
  );
}
