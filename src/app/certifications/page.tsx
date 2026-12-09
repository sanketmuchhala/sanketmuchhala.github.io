import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site-metadata";
import { buildBreadcrumbJsonLd, buildCollectionJsonLd } from "@/lib/structured-data";
import { CenteredPage } from "@/components/centered-page";
import { JsonLd } from "@/components/json-ld";
import { CertificationList } from "@/components/certification-list";
import { Section } from "@/components/section";
import { certifications } from "@/data/certifications";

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
      <JsonLd
        data={buildCollectionJsonLd({
          name: "Certifications",
          description: "Professional certifications held by Sanket Muchhala.",
          path: "/certifications/",
          items: certifications.map((cert) => ({
            "@type": "EducationalOccupationalCredential",
            name: cert.name,
            credentialCategory: "certification",
            recognizedBy: { "@type": "Organization", name: cert.issuer },
            ...(cert.href ? { url: cert.href } : {}),
          })),
        })}
      />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Certifications", path: "/certifications/" },
        ])}
      />
    </CenteredPage>
  );
}
