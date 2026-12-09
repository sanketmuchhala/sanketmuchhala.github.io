import type { MetadataRoute } from "next";
import { profile } from "@/data/profile";
import { siteDescription } from "@/lib/site-metadata";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: profile.name,
    short_name: "Sanket",
    description: siteDescription,
    start_url: "/",
    scope: "/",
    display: "standalone",
    lang: "en-US",
    background_color: "#fafafa",
    theme_color: "#1a7f37",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
