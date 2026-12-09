import type { Metadata } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import "./globals.css";
import { themeInitScript } from "@/lib/theme";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { QuickJump } from "@/components/quick-jump";
import { ClaudosOverlay } from "@/components/claudos-overlay";
import { ConsoleSignature } from "@/components/console-signature";
import { FooterRibbons } from "@/components/footer-ribbons";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/** Italic only: a single editorial accent face for the intro. */
const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  weight: "400",
  style: ["italic"],
  subsets: ["latin"],
});

const description =
  "Sanket Muchhala — AI/ML engineer building applied AI systems, LLM and agent workflows, and practical software tools.";

export const metadata: Metadata = {
  metadataBase: new URL("https://sanketmuchhala.com"),
  title: {
    default: "Sanket Muchhala — AI/ML Engineer",
    template: "%s",
  },
  description,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "https://sanketmuchhala.com/",
    siteName: "Sanket Muchhala",
    title: "Sanket Muchhala — AI/ML Engineer",
    description,
  },
  twitter: {
    card: "summary",
    site: "@sanketmuchhala",
    title: "Sanket Muchhala — AI/ML Engineer",
    description,
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme="light"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${instrumentSerif.variable} antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="flex min-h-dvh flex-col justify-start sm:justify-center">
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <FooterRibbons />
        <div className="site-frame relative z-[1] flex w-full flex-col">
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
