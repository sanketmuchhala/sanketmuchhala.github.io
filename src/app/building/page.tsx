import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site-metadata";
import { buildBreadcrumbJsonLd, buildCollectionJsonLd, buildProjectJsonLd } from "@/lib/structured-data";
import { BuildingList } from "@/components/building-list";
import { CenteredPage } from "@/components/centered-page";
import { JsonLd } from "@/components/json-ld";
import { Section } from "@/components/section";
import { building } from "@/data/projects";

export const metadata: Metadata = pageMetadata(
  "Building · Sanket Muchhala",
  "Products Sanket Muchhala is actively building: MatterGraph, Merchant, and Language Lineage.",
  "/building/",
);

export default function BuildingPage() {
  return (
    <CenteredPage>
      <Section id="building" title="Building" level={1} meta={`${building.length} in progress`}>
        <BuildingList />
      </Section>
      <JsonLd
        data={buildCollectionJsonLd({
          name: "Building",
          description: "Products Sanket Muchhala is actively building.",
          path: "/building/",
          items: building.map((p) => ({
            ...buildProjectJsonLd(p),
            "@type": "SoftwareApplication",
          })),
        })}
      />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Building", path: "/building/" },
        ])}
      />
    </CenteredPage>
  );
}
