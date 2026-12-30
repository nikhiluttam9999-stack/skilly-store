import type { Metadata } from "next";
import Link from "next/link";
import { getCatalogStats, getListingSummaries } from "@/lib/db";
import {
  getPersistentAdSlots,
  listCustomListingsPersistent,
} from "@/lib/monetization";
import { PACKS } from "@/lib/packs";
import { NPM_PACKAGE_URL, serializeJsonLd, SITE_URL, slugifySegment } from "@/lib/seo";
import { listBlockedKeys } from "@/lib/store-redis-ext";
import { ListingSummary } from "@/lib/types";
import { StorefrontClient } from "@/components/StorefrontClient";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const stats = getCatalogStats();
  return {
    title: {
      absolute: "Skilly Store — Security-Audited AI Skills, MCP Servers & CLI",
    },
    description: `Browse, security-scan, and install ${stats.total.toLocaleString()}+ AI agent skills (SKILL.md), MCP servers, plugins, and coding rules across ${stats.categories} categories via npx skilly-store.`,
    alternates: { canonical: `${SITE_URL}/` },
  };
}

export default async function HomePage() {
  const baseListings = getListingSummaries();
  const [customListings, adSlots, blocked] = await Promise.all([
    listCustomListingsPersistent(),
    getPersistentAdSlots(),
    listBlockedKeys(),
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

  const listings = [...customSummaries, ...baseListings].filter((item) => {
    if (blocked.has(`slug:${item.slug.toLowerCase()}`)) return false;
    if (
      item.githubUrl &&
      blocked.has(`repo:${item.githubUrl.trim().toLowerCase().replace(/\/+$/, "")}`)
    ) {
      return false;
    }
    return true;
  });

  const categoryCountsMap = new Map<string, number>();
  for (const item of listings) {
    if (item.category) {
      categoryCountsMap.set(item.category, (categoryCountsMap.get(item.category) || 0) + 1);
    }
  }
  const initialCategories = [...categoryCountsMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([name]) => name);

  const recommended = [...listings].sort((a, b) => {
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
        adSlots={adSlots}
      />

      {/* Curated Starter Packs & Direct HTML Index */}
      <nav
        aria-label="Skilly Store Packs and Directory Index"
        className="mt-10 space-y-5 rounded-2xl border border-slate-800/70 bg-[#0c1018] p-5 text-xs text-slate-400"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-white">
              Audited Starter Stacks &amp; Category Hubs
            </h2>
            <p className="mt-1 max-w-3xl leading-relaxed text-slate-400">
              Explore {listings.length.toLocaleString()}+ scanned{" "}
              <strong className="text-slate-200">SKILL.md</strong> workflows and{" "}
              <strong className="text-slate-200">MCP servers</strong> or install pre-audited A+ starter bundles via{" "}
              <code className="text-emerald-300">npx skilly-store</code>.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <a
              href="https://chatgpt.com/plugins/plugin_asdk_app_6b1c461af2b48191ae9d978d0b54587d"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl bg-emerald-500 px-3 py-2 font-bold text-slate-950 hover:bg-emerald-400"
            >
              Install in ChatGPT →
            </a>
            <Link
              href="/mcp"
              className="rounded-xl border border-indigo-500/40 bg-indigo-500/15 px-3 py-2 font-medium text-indigo-200 hover:bg-indigo-500/25"
            >
              Claude / Cursor MCP →
            </Link>
            <Link
              href="/directory"
              className="rounded-xl border border-slate-700 bg-[#111622] px-3 py-2 font-medium text-slate-200 hover:border-emerald-500/40 hover:text-emerald-300"
            >
              Browse HTML Directory →
            </Link>
            <a
              href={NPM_PACKAGE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 font-medium text-emerald-300 hover:bg-emerald-500/20"
            >
              npm CLI →
            </a>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {PACKS.map((p) => (
            <Link
              key={p.slug}
              href={`/packs/${p.slug}`}
              className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-300 hover:bg-emerald-500/20"
            >
              {p.name}
            </Link>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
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

        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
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
          <div className="ml-auto flex flex-wrap gap-4">
            <Link href="/sponsor" className="font-medium text-slate-300 hover:text-white">
              Sponsor a Category →
            </Link>
            <Link href="/teams" className="font-semibold text-indigo-300 hover:text-indigo-200">
              Skilly Teams Enterprise →
            </Link>
          </div>
        </div>
      </nav>
    </>
  );
}
