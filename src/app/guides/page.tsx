import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, Clock, ShieldCheck } from "lucide-react";
import { GUIDES } from "@/lib/guides";
import { serializeJsonLd, SITE_URL } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Engineering Guides, MCP Comparisons & Security Playbooks",
  description:
    "Original technical guides by LUPIX AI covering MCP servers, SKILL.md vs .cursorrules, Mobile vs Laptop AI agent compatibility, security auditing, and Creator monetization.",
  alternates: {
    canonical: "/guides",
  },
  openGraph: {
    title: "Skilly Store Guides — AI Agent Architecture, MCPs & Security",
    description:
      "Deep-dive engineering playbooks and comparisons for Antigravity, Claude Code, Cursor, Gemini CLI, Codex, and Windsurf builders.",
    type: "website",
    url: `${SITE_URL}/guides`,
  },
};

export default function GuidesIndexPage() {
  const collectionJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Skilly Store Engineering Guides",
    description:
      "Original technical guides covering MCP servers, Agent Skills, device compatibility, and agent security.",
    url: `${SITE_URL}/guides`,
    publisher: {
      "@type": "Organization",
      name: "LUPIX AI",
      url: `${SITE_URL}/company`,
    },
    hasPart: GUIDES.map((g) => ({
      "@type": "TechArticle",
      headline: g.title,
      url: `${SITE_URL}/guides/${g.slug}`,
      datePublished: g.publishedAt,
      dateModified: g.updatedAt,
      author: { "@type": "Person", name: g.authorName },
    })),
  };

  return (
    <div className="space-y-8 pb-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(collectionJsonLd) }}
      />

      <section className="rounded-3xl border border-slate-800 bg-gradient-to-br from-[#0f1624] via-[#0c111b] to-[#090b10] p-6 sm:p-10">
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
          <BookOpen className="h-3.5 w-3.5" />
          <span>LUPIX AI Engineering Guides</span>
        </div>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-white sm:text-4xl">
          AI Agent Playbooks, MCP Guides &amp; Security Checklists
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-300 sm:text-base">
          Practical engineering guides written by the LUPIX AI team to help you pick
          verified MCP servers, understand Mobile vs. Laptop extension compatibility,
          audit skills before installation, and monetize open-source tools fairly.
        </p>
      </section>

      <section className="grid gap-5 md:grid-cols-2">
        {GUIDES.map((guide) => (
          <article
            key={guide.slug}
            className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#111622] p-6 transition hover:border-emerald-500/40"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-semibold text-emerald-300">
                  {guide.category}
                </span>
                <span className="inline-flex items-center gap-1 text-slate-400">
                  <Clock className="h-3 w-3" />
                  {guide.readMinutes} min read
                </span>
              </div>

              <h2 className="mt-3 text-lg font-bold text-white">
                <Link
                  href={`/guides/${guide.slug}`}
                  className="hover:text-emerald-300 transition-colors"
                >
                  {guide.title}
                </Link>
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
                {guide.description}
              </p>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-slate-800/80 pt-4 text-xs">
              <span className="text-slate-400">
                By <strong className="text-slate-200">{guide.authorName}</strong>
              </span>
              <Link
                href={`/guides/${guide.slug}`}
                className="inline-flex items-center gap-1 font-semibold text-emerald-400 hover:text-emerald-300"
              >
                <span>Read Guide</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </article>
        ))}
      </section>

      <section className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-emerald-500/20 bg-[#0c1318] p-6 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
          <div>
            <h2 className="text-sm font-semibold text-white">
              Ready to explore all verified extensions?
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Filter 2,296+ AI agent tools by Trust Grade, AI assistant, or Mobile/Laptop
              compatibility on Skilly Store.
            </p>
          </div>
        </div>
        <Link
          href="/"
          className="inline-flex shrink-0 items-center rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
        >
          Browse Store
        </Link>
      </section>
    </div>
  );
}
