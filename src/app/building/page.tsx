import type { Metadata } from "next";
import { BuildingList } from "@/components/building-list";
import { CenteredPage } from "@/components/centered-page";
import { Section } from "@/components/section";
import { building } from "@/data/projects";

export const metadata: Metadata = {
  title: "Building · Sanket Muchhala",
  description:
    "Products Sanket Muchhala is actively building: MatterGraph, Merchant, and Language Lineage.",
  alternates: { canonical: "/building/" },
};

export default function BuildingPage() {
  return (
    <CenteredPage compact>
      <Section id="building" title="Building" level={1} meta={`${building.length} in progress`}>
        <BuildingList />
      </Section>
    </CenteredPage>
  );
}
