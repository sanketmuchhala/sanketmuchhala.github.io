import type { Metadata } from "next";
import { LegacyRedirect } from "@/components/legacy-redirect";

export const metadata: Metadata = {
  title: "Projects · Sanket Muchhala",
  robots: { index: false, follow: true },
};

export default function LegacyProjectsPage() {
  return <LegacyRedirect to="/#projects" />;
}
