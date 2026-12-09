import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site-metadata";
import { CenteredPage } from "@/components/centered-page";
import { CertificationList } from "@/components/certification-list";
import { Section } from "@/components/section";

export const metadata: Metadata = pageMetadata(
  "Certifications · Sanket Muchhala",
  "Professional certifications held by Sanket Muchhala.",
  "/certifications/",
);

export default function CertificationsPage() {
  return (
    <CenteredPage>
      <Section id="certifications" title="Certifications" level={1} center>
        <CertificationList />
      </Section>
    </CenteredPage>
  );
}
