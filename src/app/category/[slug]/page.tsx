import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ListingCard } from "@/components/ListingCard";
import { getListingSummaries } from "@/lib/db";
import { serializeJsonLd, SITE_URL, slugifySegment } from "@/lib/seo";
import { listBlockedKeys } from "@/lib/store-redis-ext";

export const revalidate = 3600;

function findCategoryName(slug: string): string | null {
  const listings = getListingSummaries();
  for (const l of listings) {
    if (l.category && slugifySegment(l.category) === slug) {
      return l.category;
    }
  }
  return null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const category = findCategoryName(slug);
  if (!category) {
    return { title: "Category Not Found", robots: { index: false, follow: false } };
  }
  const canonical = `${SITE_URL}/category/${slug}`;
  return {
    title: `${category} AI Skills, MCP Servers & Plugins`,
    description: `Browse security-scanned ${category} extensions on Skilly Store. Works across Antigravity, Claude Code, Cursor, Gemini CLI, Codex, and Windsurf via npx skilly-store.`,
    alternates: { canonical },
    openGraph: {
      title: `${category} AI Extensions | Skilly Store`,
      description: `Top verified ${category} skills, MCP servers, and coding plugins.`,
      url: canonical,
      type: "website",
    },
  };
}

export default async function CategoryHubPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const category = findCategoryName(slug);
  if (!category) notFound();

  const blocked = await listBlockedKeys();
  const items = getListingSummaries()
    .filter((l) => {
      if (l.category !== category) return false;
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
    name: `${category} — Skilly Store`,
    url: `${SITE_URL}/category/${slug}`,
    description: `Curated ${category} AI agent skills, MCP servers, and plugins (${items.length} extensions).`,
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
        <span className="text-slate-200">{category}</span>
      </nav>

      <header className="rounded-2xl border border-slate-800 bg-[#111622] p-6">
        <h1 className="text-2xl font-bold text-white sm:text-3xl">
          {category} AI Skills, MCP Servers &amp; Plugins
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-300">
          {items.length.toLocaleString()} indexed {category} extensions with static security checks, device compatibility labels, and direct CLI installs via{" "}
          <code className="text-emerald-300">npx skilly-store</code>.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {top.map((item) => (
          <ListingCard key={item.id} item={item} />
        ))}
      </div>

      {totalPages > 1 && (
        <nav
          aria-label="Category pagination"
          className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#111622] px-4 py-3 text-sm text-slate-300"
        >
          <span>
            Page {currentPage} of {totalPages} · Showing {start + 1}–{start + top.length} of{" "}
            {items.length.toLocaleString()}
          </span>
          <div className="flex items-center gap-2">
            {currentPage > 1 && (
              <Link
                href={currentPage === 2 ? `/category/${slug}` : `/category/${slug}?page=${currentPage - 1}`}
                className="rounded-lg border border-slate-700 px-3 py-1.5 hover:border-emerald-500/50 hover:text-white"
              >
                Previous
              </Link>
            )}
            {currentPage < totalPages && (
              <Link
                href={`/category/${slug}?page=${currentPage + 1}`}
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
