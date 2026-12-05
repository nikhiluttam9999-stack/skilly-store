import type { Metadata } from "next";
import { getCatalogStats, getListingSummaries } from "@/lib/db";
import {
  getPersistentAdSlots,
  listCustomListingsPersistent,
} from "@/lib/monetization";
import { serializeJsonLd, SITE_URL } from "@/lib/seo";
import { ListingSummary } from "@/lib/types";
import { StorefrontClient } from "@/components/StorefrontClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string }>;
}): Promise<Metadata> {
  const params = await searchParams;
  const stats = getCatalogStats();
  const category = params.category?.trim();
  const q = params.q?.trim();

  if (category && category !== "all") {
    const title = `${category} AI Skills, MCPs & Plugins`;
    const description = `Explore verified ${category} extensions on Skilly Store—compatibility-checked for Antigravity, Claude Code, Cursor, Gemini CLI, Codex & Windsurf.`;
    const canonical = `${SITE_URL}/?category=${encodeURIComponent(category)}`;
    return {
      title,
      description,
      alternates: { canonical },
      openGraph: { title: `${title} | Skilly Store`, description, url: canonical },
    };
  }

  if (q) {
    return {
      title: `Search "${q}" in ${stats.total.toLocaleString()}+ AI Extensions`,
      description: `Browse matching AI skills, MCP servers, plugins, and coding artifacts for "${q}" on Skilly Store.`,
      robots: { index: false, follow: true },
    };
  }

  return {
    title: {
      absolute: "Skilly Store — Verified AI Skills, MCP Servers, Plugins & Artifacts",
    },
    description: `Browse ${stats.total.toLocaleString()}+ security-checked AI agent extensions (${stats.skills} Skills, ${stats.mcps} MCPs, ${stats.plugins} Plugins, ${stats.artifacts} Artifacts) across ${stats.categories} categories by LUPIX AI.`,
    alternates: { canonical: `${SITE_URL}/` },
  };
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string }>;
}) {
  const params = await searchParams;
  const baseListings = getListingSummaries();
  const [customListings, adSlots] = await Promise.all([
    listCustomListingsPersistent(),
    getPersistentAdSlots(),
  ]);

  const seen = new Set(baseListings.map((l) => l.slug));
  const customSummaries: ListingSummary[] = customListings
    .filter((c) => !seen.has(c.slug))
    .map(
      ({ readmeMarkdown: _r, securityFlags: _s, installCommands: _i, ...summary }) => {
        void _r;
        void _s;
        void _i;
        return summary;
      }
    );

  const listings = [...customSummaries, ...baseListings];

  const topItems = [...listings]
    .sort((a, b) => b.githubStars - a.githubStars)
    .slice(0, 12);

  const collectionJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Skilly Store AI Agent Extensions Directory",
    url: `${SITE_URL}/`,
    description: `Directory of ${listings.length}+ verified AI agent skills, MCP servers, IDE plugins, and coding rules.`,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: listings.length,
      itemListElement: topItems.map((item, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        name: item.name,
        url: `${SITE_URL}/items/${encodeURIComponent(item.slug)}`,
      })),
    },
  };

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "What is Skilly Store by LUPIX AI?",
        acceptedAnswer: {
          "@type": "Answer",
          text: `Skilly Store is a free marketplace and security-checked directory indexing ${listings.length.toLocaleString()}+ AI agent Skills (SKILL.md), MCP Servers, IDE Plugins, and Coding Artifacts across Antigravity, Claude Code, Cursor, Gemini CLI, Codex, and Windsurf.`,
        },
      },
      {
        "@type": "Question",
        name: "Which Skilly Store extensions work on Mobile vs. Laptop?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Every listing is classified as Laptop & Mobile (portable Markdown workflows and remote HTTP MCP servers) or Laptop Only (local stdio MCPs, IDE plugins, Docker, and browser tools).",
        },
      },
      {
        "@type": "Question",
        name: "How do creators earn money on Skilly Store?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Open-source creators can claim or publish extensions in Creator Studio (/creator) using skilly-verify:<handle> and earn 70% of attributed Direct Sponsor & Ad Pool revenue via UPI or PayPal.",
        },
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd([collectionJsonLd, faqJsonLd]),
        }}
      />
      <StorefrontClient
        initialListings={listings}
        initialCategory={params.category || "all"}
        initialQuery={params.q || ""}
        adSlots={adSlots}
      />
    </>
  );
}
