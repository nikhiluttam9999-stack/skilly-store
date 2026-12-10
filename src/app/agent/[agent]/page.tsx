import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ListingCard } from "@/components/ListingCard";
import { getListingSummaries } from "@/lib/db";
import { serializeJsonLd, SITE_URL } from "@/lib/seo";
import { listBlockedKeys } from "@/lib/store-redis-ext";
import { AgentTarget } from "@/lib/types";

export const revalidate = 3600;

const AGENT_HUBS: Record<
  string,
  { agent: AgentTarget; title: string; summary: string; pathHint: string }
> = {
  antigravity: {
    agent: "Antigravity",
    title: "Antigravity AI Agent Skills & MCP Servers",
    summary:
      "Install verified SKILL.md workflows and MCP configurations directly into ~/.gemini/config/skills/ for Google Antigravity.",
    pathHint: "~/.gemini/config/skills/<slug>",
  },
  "claude-code": {
    agent: "Claude Code",
    title: "Claude Code Skills, Plugins & MCP Servers",
    summary:
      "Install curated skills, marketplace plugins, and MCP tool integrations for Anthropic Claude Code (~/.claude/skills).",
    pathHint: "npx skilly-store install <slug> --agent claude-code",
  },
  cursor: {
    agent: "Cursor",
    title: "Cursor Rules (.cursorrules), Skills & MCPs",
    summary:
      "Drop-in Cursor rules (.cursor/rules), workflow skills, and MCP servers audited for repository safety.",
    pathHint: ".cursor/rules/<slug>",
  },
  "gemini-cli": {
    agent: "Gemini CLI",
    title: "Gemini CLI Skills & Tool Extensions",
    summary:
      "Extend Google Gemini CLI with verified SKILL.md instructions and MCP server definitions.",
    pathHint: "~/.gemini/skills/<slug>",
  },
  codex: {
    agent: "Codex",
    title: "OpenAI Codex CLI Agent Skills & Tools",
    summary:
      "Portable agent skills and security-scanned MCP servers compatible with OpenAI Codex CLI.",
    pathHint: "~/.codex/skills/<slug>",
  },
  windsurf: {
    agent: "Windsurf",
    title: "Windsurf Rules & MCP Extensions",
    summary:
      "Coding rules, workflows, and MCP integrations for Windsurf AI IDE.",
    pathHint: ".windsurf/rules/<slug>",
  },
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ agent: string }>;
}): Promise<Metadata> {
  const { agent } = await params;
  const hub = AGENT_HUBS[agent.toLowerCase()];
  if (!hub) return { title: "Agent Hub Not Found", robots: { index: false, follow: false } };
  const canonical = `${SITE_URL}/agent/${agent.toLowerCase()}`;
  return {
    title: hub.title,
    description: hub.summary,
    alternates: { canonical },
    openGraph: { title: `${hub.title} | Skilly Store`, description: hub.summary, url: canonical },
  };
}

export default async function AgentHubPage({
  params,
  searchParams,
}: {
  params: Promise<{ agent: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { agent } = await params;
  const sp = await searchParams;
  const hub = AGENT_HUBS[agent.toLowerCase()];
  if (!hub) notFound();

  const blocked = await listBlockedKeys();
  const items = getListingSummaries()
    .filter((l) => {
      if (!l.compatibleAgents.includes(hub.agent)) return false;
      if (blocked.has(`slug:${l.slug.toLowerCase()}`)) return false;
      if (
        l.githubUrl &&
        blocked.has(`repo:${l.githubUrl.trim().toLowerCase().replace(/\/+$/, "")}`)
      ) {
        return false;
      }
      return true;
    })
    .sort((a, b) => (b.isFeatured ? 1000000 : 0) + b.githubStars - ((a.isFeatured ? 1000000 : 0) + a.githubStars));

  const perPage = 24;
  const totalPages = Math.max(1, Math.ceil(items.length / perPage));
  const currentPage = Math.min(totalPages, Math.max(1, Math.floor(Number(sp.page) || 1)));
  const start = (currentPage - 1) * perPage;
  const top = items.slice(start, start + perPage);
  const collectionJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: hub.title,
    url: `${SITE_URL}/agent/${agent.toLowerCase()}`,
    description: hub.summary,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: items.length,
      itemListElement: top.slice(0, 12).map((item, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        name: item.name,
        url: `${SITE_URL}/items/${encodeURIComponent(item.slug)}`,
      })),
    },
  };

  return (
    <div className="space-y-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(collectionJsonLd) }}
      />
      <nav className="flex items-center gap-2 text-xs text-slate-400">
        <Link href="/" className="hover:text-emerald-400">
          Skilly Store
        </Link>
        <span>/</span>
        <span className="text-slate-200">{hub.agent}</span>
      </nav>

      <header className="rounded-2xl border border-slate-800 bg-[#111622] p-6">
        <h1 className="text-2xl font-bold text-white sm:text-3xl">{hub.title}</h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-300">{hub.summary}</p>
        <p className="mt-2 text-xs text-emerald-300">
          {items.length.toLocaleString()} compatible extensions · Target path:{" "}
          <code>{hub.pathHint}</code>
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {top.map((item) => (
          <ListingCard key={item.id} item={item} />
        ))}
      </div>

      {totalPages > 1 && (
        <nav
          aria-label="Agent pagination"
          className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#111622] px-4 py-3 text-sm text-slate-300"
        >
          <span>
            Page {currentPage} of {totalPages} · Showing {start + 1}–{start + top.length} of{" "}
            {items.length.toLocaleString()}
          </span>
          <div className="flex items-center gap-2">
            {currentPage > 1 && (
              <Link
                href={
                  currentPage === 2
                    ? `/agent/${agent.toLowerCase()}`
                    : `/agent/${agent.toLowerCase()}?page=${currentPage - 1}`
                }
                className="rounded-lg border border-slate-700 px-3 py-1.5 hover:border-emerald-500/50 hover:text-white"
              >
                Previous
              </Link>
            )}
            {currentPage < totalPages && (
              <Link
                href={`/agent/${agent.toLowerCase()}?page=${currentPage + 1}`}
                className="rounded-lg bg-emerald-500/15 px-3 py-1.5 text-emerald-300 ring-1 ring-emerald-500/30 hover:bg-emerald-500/25"
              >
                Next
              </Link>
            )}
          </div>
        </nav>
      )}
    </div>
  );
}
