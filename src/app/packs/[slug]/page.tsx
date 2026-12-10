import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ListingCard } from "@/components/ListingCard";
import { getListingBySlug } from "@/lib/db";
import { getPackBySlug, PACKS } from "@/lib/packs";
import { serializeJsonLd, SITE_URL } from "@/lib/seo";
import { ListingSummary } from "@/lib/types";

export const revalidate = 3600;

export function generateStaticParams() {
  return PACKS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const pack = getPackBySlug(slug);
  if (!pack) {
    return { title: "Pack Not Found", robots: { index: false, follow: false } };
  }
  const canonical = `${SITE_URL}/packs/${encodeURIComponent(pack.slug)}`;
  return {
    title: `${pack.name} — Audited AI Starter Pack`,
    description: pack.description,
    alternates: { canonical },
    openGraph: {
      title: `${pack.name} | Skilly Store`,
      description: pack.tagline,
      url: canonical,
      type: "website",
    },
  };
}

export default async function PackDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const pack = getPackBySlug(slug);
  if (!pack) notFound();

  const resolved: ListingSummary[] = [];
  for (const itemSlug of pack.slugs) {
    const found = getListingBySlug(itemSlug).listing;
    if (found) {
      const { readmeMarkdown: _r, securityFlags: _s, installCommands: _i, ...summary } = found;
      void _r;
      void _s;
      void _i;
      resolved.push(summary);
    }
  }

  const installCommand = resolved
    .map((item) => `npx skilly-store install ${item.slug} --agent ${pack.cliAgentFlag}`)
    .join(" && ");

  const packJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: pack.name,
    url: `${SITE_URL}/packs/${encodeURIComponent(pack.slug)}`,
    description: pack.description,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: resolved.length,
      itemListElement: resolved.map((item, idx) => ({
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
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(packJsonLd) }}
      />
      <nav className="flex items-center gap-2 text-xs text-slate-400">
        <Link href="/" className="hover:text-emerald-400">
          Skilly Store
        </Link>
        <span>/</span>
        <span className="text-slate-200">{pack.name}</span>
      </nav>

      <header className="space-y-4 rounded-2xl border border-emerald-500/25 bg-[#111622] p-6">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full bg-emerald-500/15 px-3 py-1 font-semibold text-emerald-300 ring-1 ring-emerald-500/30">
            Audited Starter Stack · {resolved.length} Extensions
          </span>
          <span className="rounded-full bg-slate-800 px-3 py-1 text-slate-300">
            Target: {pack.targetAgent}
          </span>
        </div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">{pack.name}</h1>
        <p className="max-w-3xl text-sm text-slate-300">{pack.description}</p>

        <div className="rounded-xl border border-slate-800 bg-[#090c14] p-4">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            1-Command Stack Install
          </p>
          <pre className="overflow-x-auto text-xs text-emerald-300">
            <code>{installCommand}</code>
          </pre>
        </div>

        <div className="flex flex-wrap gap-3 text-xs">
          <Link
            href={`/teams`}
            className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-2 font-medium text-indigo-300 hover:bg-indigo-500/20"
          >
            Enforce this allowlist in Skilly Teams →
          </Link>
          <Link
            href="/directory"
            className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-slate-300 hover:text-white"
          >
            Browse full directory →
          </Link>
        </div>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {resolved.map((item) => (
          <ListingCard key={item.id} item={item} />
        ))}
      </div>
    </div>
  );
}
