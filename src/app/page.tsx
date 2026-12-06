import type { Metadata } from "next";
import Link from "next/link";
import { getCatalogStats, getListingSummaries } from "@/lib/db";
import {
  getPersistentAdSlots,
  listCustomListingsPersistent,
} from "@/lib/monetization";
import { NPM_PACKAGE_URL, serializeJsonLd, SITE_URL, slugifySegment } from "@/lib/seo";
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

  const categoryCountsMap = new Map<string, number>();
  for (const item of listings) {
    if (item.category) {
      categoryCountsMap.set(item.category, (categoryCountsMap.get(item.category) || 0) + 1);
    }
  }
  const initialCategories = [...categoryCountsMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([name]) => name);

  const reqCategory = params.category?.trim() || "all";
  const reqQuery = params.q?.trim().toLowerCase() || "";

  const recommended = [...listings]
    .filter((item) => {
      if (reqCategory !== "all" && item.category !== reqCategory) return false;
      if (!reqQuery) return true;
      return (
        item.name.toLowerCase().includes(reqQuery) ||
        item.tagline.toLowerCase().includes(reqQuery) ||
        item.category.toLowerCase().includes(reqQuery) ||
        item.authorHandle.toLowerCase().includes(reqQuery) ||
        item.tags.some((t) => t.toLowerCase().includes(reqQuery))
      );
    })
    .sort((a, b) => {
      const scoreA = (a.isFeatured ? 1000000 : 0) + a.installCount * 2 + a.githubStars;
      const scoreB = (b.isFeatured ? 1000000 : 0) + b.installCount * 2 + b.githubStars;
      return scoreB - scoreA;
    });

  // Slim SSR slice keeps homepage HTML ~120 KB instead of 2.8 MB; client hydrates full catalog cleanly
  const initialSliceMap = new Map<string, ListingSummary>();
  for (const item of listings) {
    if (item.isFeatured) initialSliceMap.set(item.slug, item);
  }
  for (const item of recommended.slice(0, 48)) {
    initialSliceMap.set(item.slug, item);
  }
  const initialListings = [...initialSliceMap.values()];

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
        initialListings={initialListings}
        totalCatalogCount={listings.length}
        initialCategories={initialCategories}
        initialCategory={params.category || "all"}
        initialQuery={params.q || ""}
        adSlots={adSlots}
      />

      {/* Semantic Crawl & AI Discovery Index */}
      <nav
        aria-label="Skilly Store Directory Index"
        className="mt-10 rounded-2xl border border-slate-800/70 bg-[#0c1018] p-5 text-xs text-slate-400"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-white">
              About Skilly Store (skilly-store.vercel.app)
            </h2>
            <p className="mt-1 max-w-3xl leading-relaxed text-slate-400">
              Skilly Store by LUPIX AI is an open developer directory and CLI (
              <code className="text-emerald-300">npx skilly-store</code>) indexing{" "}
              {listings.length.toLocaleString()}+ verified{" "}
              <strong className="text-slate-200">SKILL.md</strong> workflows,{" "}
              <strong className="text-slate-200">MCP servers</strong>, IDE plugins, and
              coding rules for Antigravity, Claude Code, Cursor, Gemini CLI, Codex, and Windsurf.
            </p>
          </div>
          <a
            href={NPM_PACKAGE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 font-medium text-emerald-300 hover:bg-emerald-500/20"
          >
            Install CLI via npm →
          </a>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {initialCategories.map((cat) => (
            <Link
              key={cat}
              href={`/category/${slugifySegment(cat)}`}
              className="rounded-lg border border-slate-800 bg-[#111622] px-2.5 py-1 text-[11px] text-slate-300 hover:border-emerald-500/40 hover:text-emerald-300"
            >
              {cat} ({categoryCountsMap.get(cat) || 0})
            </Link>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
          <span className="font-semibold text-slate-300">By AI Tool:</span>
          {[
            ["antigravity", "Antigravity"],
            ["claude-code", "Claude Code"],
            ["cursor", "Cursor"],
            ["gemini-cli", "Gemini CLI"],
            ["codex", "Codex"],
            ["windsurf", "Windsurf"],
          ].map(([slug, label]) => (
            <Link
              key={slug}
              href={`/agent/${slug}`}
              className="hover:text-emerald-300 hover:underline"
            >
              {label}
            </Link>
          ))}
          <Link href="/teams" className="ml-auto font-semibold text-indigo-300 hover:text-indigo-200">
            Skilly Teams Enterprise Registry →
          </Link>
        </div>
      </nav>
    </>
  );
}
