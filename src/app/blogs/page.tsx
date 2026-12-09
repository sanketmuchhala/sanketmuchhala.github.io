import type { Metadata } from "next";
import { LegacyRedirect } from "@/components/legacy-redirect";

export const metadata: Metadata = {
  title: "Writing · Sanket Muchhala",
  robots: { index: false, follow: true },
};

export default function LegacyBlogsPage() {
  return <LegacyRedirect to="/writing/" />;
}
