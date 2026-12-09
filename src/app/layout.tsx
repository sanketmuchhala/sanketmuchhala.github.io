import type { Metadata, Viewport } from "next";
import { readFileSync } from "node:fs";
import path from "node:path";
import { profile } from "@/data/profile";
import { pageMetadata, siteDescription, siteUrl } from "@/lib/site-metadata";
import { buildRootGraphJsonLd } from "@/lib/structured-data";
import "./globals.css";
import { themeInitScript } from "@/lib/theme";
import { JsonLd } from "@/components/json-ld";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { QuickJump } from "@/components/quick-jump";
import { ClaudosOverlay } from "@/components/claudos-overlay";
import { ConsoleSignature } from "@/components/console-signature";

export const metadata: Metadata = {
  ...pageMetadata("Sanket Muchhala — AI/ML Engineer", siteDescription, "/"),
  metadataBase: new URL(siteUrl),
  applicationName: profile.name,
  authors: [{ name: profile.name, url: siteUrl }],
  creator: profile.name,
  verification: {
    google: readFileSync(path.join(process.cwd(), "public", "TXT"), "utf8")
      .replace(/^google-site-verification=/, "")
      .trim(),
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  alternates: {
    canonical: "/",
    types: {
      // RSS is discoverable through metadata; the titled llms.txt and
      // profile.json links are rendered by hand in the root <head>.
      "application/rss+xml": "/feed.xml",
    },
  },
  // Setting `icons` replaces the automatic app/icon.png tag, so the
  // favicon has to be listed here too.
  icons: {
    icon: [{ url: "/favicon.png", type: "image/png" }],
    shortcut: "/favicon.png",
    apple: "/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafafa" },
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme="light"
      suppressHydrationWarning
      className="antialiased"
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <link
          rel="alternate"
          type="text/plain"
          title="LLMs Index"
          href="/llms.txt"
        />
        <link
          rel="alternate"
          type="application/json"
          title="Structured Profile"
          href="/profile.json"
        />
        <link rel="author" href="/humans.txt" />
        <JsonLd data={buildRootGraphJsonLd()} />
      </head>
      <body className="flex min-h-dvh flex-col justify-start sm:justify-center">
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <div className="site-frame flex w-full flex-col">
          <SiteHeader />
          <div className="flex flex-1 flex-col">{children}</div>
          <SiteFooter />
        </div>
        <QuickJump />
        <ClaudosOverlay />
        <ConsoleSignature />
      </body>
    </html>
  );
}
