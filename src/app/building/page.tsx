import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site-metadata";
import { BuildingList } from "@/components/building-list";
import { CenteredPage } from "@/components/centered-page";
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
    </CenteredPage>
  );
}
