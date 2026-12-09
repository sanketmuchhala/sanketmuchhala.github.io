import type { Metadata } from "next";
import { CenteredPage } from "@/components/centered-page";
import { CertificationList } from "@/components/certification-list";
import { Section } from "@/components/section";

export const metadata: Metadata = {
  title: "Certifications · Sanket Muchhala",
  description: "Professional certifications held by Sanket Muchhala.",
  alternates: { canonical: "/certifications/" },
};

export default function CertificationsPage() {
  return (
    <CenteredPage>
      <Section id="certifications" title="Certifications" level={1} center>
        <CertificationList />
      </Section>
    </CenteredPage>
  );
}
