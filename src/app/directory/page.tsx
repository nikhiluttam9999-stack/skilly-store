import type { Metadata } from "next";
import Link from "next/link";
import { getAllListings } from "@/lib/db";
import { PACKS } from "@/lib/packs";
import { SITE_URL, slugifySegment } from "@/lib/seo";
import { listBlockedKeys } from "@/lib/store-redis-ext";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Full Extension Directory — Verified AI Skills, MCPs & Plugins",
  description:
    "Browse the complete crawlable index of security-audited AI agent skills, MCP servers, plugins, and coding rules on Skilly Store.",
  alternates: { canonical: `${SITE_URL}/directory` },
};

export default async function DirectoryPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const sp = await searchParams;
  const blocked = await listBlockedKeys();
  const richItems = getAllListings()
    .filter((item) => {
      if (blocked.has(`slug:${item.slug.toLowerCase()}`)) return false;
      if (
        item.githubUrl &&
        blocked.has(`repo:${item.githubUrl.trim().toLowerCase().replace(/\/+$/, "")}`)
      ) {
        return false;
      }
      return (
        item.isFeatured ||
        item.githubStars >= 500 ||
        (item.readmeMarkdown || "").length >= 600
      );
    })
    .sort((a, b) => (b.isFeatured ? 1000000 : 0) + b.githubStars - ((a.isFeatured ? 1000000 : 0) + a.githubStars));

  const perPage = 60;
  const totalPages = Math.max(1, Math.ceil(richItems.length / perPage));
  const currentPage = Math.min(totalPages, Math.max(1, Math.floor(Number(sp.page) || 1)));
  const start = (currentPage - 1) * perPage;
  const pageItems = richItems.slice(start, start + perPage);

  const categories = [...new Set(richItems.map((i) => i.category).filter(Boolean))].sort();

  return (
    <div className="space-y-8">
      <header className="rounded-2xl border border-slate-800 bg-[#111622] p-6">
        <h1 className="text-2xl font-bold text-white sm:text-3xl">
          Skilly Store Extension Directory
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-300">
          Direct HTML index of {richItems.length.toLocaleString()} documented &amp; starred AI skills, MCP servers, plugins, and artifacts—plus curated starter packs and category hubs.
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          {PACKS.map((p) => (
            <Link
              key={p.slug}
              href={`/packs/${p.slug}`}
              className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20"
            >
              Pack: {p.name}
            </Link>
          ))}
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {categories.map((cat) => (
            <Link
              key={cat}
              href={`/category/${slugifySegment(cat)}`}
              className="rounded-lg border border-slate-800 bg-[#0c1018] px-2.5 py-1 text-xs text-slate-300 hover:border-slate-600 hover:text-white"
            >
              {cat}
            </Link>
          ))}
        </div>
      </header>

      <section className="rounded-2xl border border-slate-800 bg-[#111622] p-6">
        <div className="mb-4 flex items-center justify-between text-xs text-slate-400">
          <span>
            Showing {start + 1}–{start + pageItems.length} of {richItems.length.toLocaleString()} indexed extensions
          </span>
          <span>
            Page {currentPage} of {totalPages}
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {pageItems.map((item) => (
            <Link
              key={item.id}
              href={`/items/${encodeURIComponent(item.slug)}`}
              className="rounded-xl border border-slate-800/80 bg-[#0b0f17] p-3.5 transition hover:border-emerald-500/40"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-sm font-semibold text-white">
                  {item.name}
                </span>
                <span
                  className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                    item.trustGrade === "A+" || item.trustGrade === "A"
                      ? "bg-emerald-500/15 text-emerald-300"
                      : item.trustGrade === "B"
                        ? "bg-slate-800 text-sky-300"
                        : "bg-amber-500/15 text-amber-300"
                  }`}
                >
                  {item.trustGrade}
                </span>
              </div>
              <p className="mt-1 line-clamp-1 text-xs text-slate-400">{item.tagline}</p>
              <p className="mt-1.5 text-[11px] text-slate-500">
                {item.itemType.toUpperCase()} · {item.category}
                {item.githubStars > 0 ? ` · ★ ${item.githubStars.toLocaleString()}` : ""}
              </p>
            </Link>
          ))}
        </div>

        <nav
          aria-label="Directory pagination"
          className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4 text-xs"
        >
          <div className="flex flex-wrap gap-1.5">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
              <Link
                key={n}
                href={n === 1 ? "/directory" : `/directory?page=${n}`}
                className={`rounded-lg px-2.5 py-1 font-medium ${
                  n === currentPage
                    ? "bg-emerald-500 text-slate-950"
                    : "border border-slate-800 bg-[#0b0f17] text-slate-300 hover:border-slate-600"
                }`}
              >
                {n}
              </Link>
            ))}
          </div>
          <Link href="/feed.xml" className="text-emerald-400 hover:underline">
            RSS Feed (feed.xml)
          </Link>
        </nav>
      </section>
    </div>
  );
}
