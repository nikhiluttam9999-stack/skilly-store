import type { Metadata, Viewport } from "next";
import Link from "next/link";
import Script from "next/script";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import { ConsentBanner } from "@/components/ConsentBanner";
import { Navbar } from "@/components/Navbar";
import { TrafficTracker } from "@/components/TrafficTracker";
import { getCatalogStats } from "@/lib/db";
import {
  buildOrganizationJsonLd,
  buildSoftwareCatalogJsonLd,
  buildWebSiteJsonLd,
  GITHUB_REPO_URL,
  LUPIX_WEBSITE_URL,
  NPM_PACKAGE_URL,
  serializeJsonLd,
  SITE_URL,
} from "@/lib/seo";

export const viewport: Viewport = {
  themeColor: "#090b10",
  colorScheme: "dark",
};

export async function generateMetadata(): Promise<Metadata> {
  const stats = getCatalogStats();
  const totalStr = stats.total.toLocaleString();
  const googleVerify = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim();

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: "Skilly Store — Verified AI Skills, MCP Servers, Plugins & CLI",
      template: "%s | Skilly Store",
    },
    description: `Browse, security-scan, and install ${totalStr}+ AI agent skills (SKILL.md), MCP servers, plugins, and coding artifacts for Antigravity, Claude Code, Cursor, Gemini CLI, Codex, and Windsurf via npx skilly-store.`,
    keywords: [
      "Skilly Store",
      "skilly-store",
      "skilly-store.vercel.app",
      "npx skilly-store",
      "skilly-store npm",
      "AI agent skills",
      "SKILL.md marketplace",
      "MCP server directory",
      "Model Context Protocol",
      "Claude Code plugins",
      "Cursor rules",
      "Antigravity skills",
      "Gemini CLI tools",
      "AI agent security scanner",
    ],
    authors: [{ name: "Skilly Store", url: SITE_URL }],
    creator: "Skilly Store",
    publisher: "Skilly Store",
    alternates: {
      canonical: "/",
      languages: {
        en: "/",
        "x-default": "/",
      },
    },
    ...(googleVerify ? { verification: { google: googleVerify } } : {}),
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-snippet": -1,
        "max-image-preview": "large",
        "max-video-preview": -1,
      },
    },
    openGraph: {
      title: "Skilly Store — Verified AI Skills, MCP Servers, Plugins & CLI",
      description: `Discover ${totalStr}+ security-scanned AI coding agent extensions with Mobile & Laptop compatibility checks and npm CLI (npx skilly-store).`,
      type: "website",
      url: SITE_URL,
      siteName: "Skilly Store",
      locale: "en_US",
      images: [
        {
          url: `${SITE_URL}/opengraph-image`,
          width: 1200,
          height: 630,
          alt: "Skilly Store — Verified AI Agent Skills, MCP Servers & CLI",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: "Skilly Store (skilly-store) — Registry & Security CLI for AI Agents",
      description: `${totalStr}+ Skills, MCP Servers, Plugins & Artifacts with security scanning and npx skilly-store CLI support.`,
      images: [`${SITE_URL}/opengraph-image`],
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const stats = getCatalogStats();
  const adsenseClientId = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID;
  const globalJsonLd = [
    buildOrganizationJsonLd(),
    buildWebSiteJsonLd(stats.total),
    buildSoftwareCatalogJsonLd(stats.total),
  ];

  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col bg-[#090b10] text-slate-100 antialiased selection:bg-emerald-500/30 selection:text-emerald-200">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(globalJsonLd) }}
        />
        {adsenseClientId ? (
          <Script
            async
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsenseClientId}`}
            crossOrigin="anonymous"
            strategy="afterInteractive"
          />
        ) : null}

        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-emerald-500 focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-slate-950"
        >
          Skip to main content
        </a>

        <Navbar />
        <TrafficTracker />
        <Analytics />

        <main
          id="main-content"
          className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-6 sm:px-6 lg:px-8"
        >
          {children}
        </main>

        <ConsentBanner />

        <footer className="border-t border-slate-800/80 bg-[#07090d] py-6 text-xs text-slate-500">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 sm:flex-row sm:px-6 lg:px-8">
            <span>
              © {new Date().getFullYear()} Skilly Store (skilly-store.vercel.app) · Open AI Agent Registry &amp; Security CLI.
            </span>
            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
              <Link href="/" className="hover:text-slate-300">
                Store
              </Link>
              <Link href="/teams" className="hover:text-slate-300">
                Skilly Teams
              </Link>
              <Link href="/guides" className="hover:text-slate-300">
                Guides
              </Link>
              <Link href="/creator" className="hover:text-slate-300">
                Creator Studio
              </Link>
              <Link href="/submit" className="hover:text-slate-300">
                Publish Extension
              </Link>
              <Link href="/company" className="hover:text-slate-300">
                About
              </Link>
              <a
                href={NPM_PACKAGE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-slate-300"
              >
                npm CLI (skilly-store)
              </a>
              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-slate-300"
              >
                GitHub
              </a>
              <Link href="/directory" className="hover:text-slate-300">
                Directory
              </Link>
              <Link href="/sponsor" className="hover:text-slate-300">
                Sponsor
              </Link>
              <Link href="/feed.xml" className="hover:text-slate-300">
                RSS
              </Link>
              <Link href="/llms.txt" className="hover:text-slate-300">
                llms.txt
              </Link>
              <Link href="/privacy" className="hover:text-slate-300">
                Privacy
              </Link>
              <Link href="/terms" className="hover:text-slate-300">
                Terms
              </Link>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
