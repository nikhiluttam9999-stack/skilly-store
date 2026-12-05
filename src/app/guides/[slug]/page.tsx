import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, Clock, ExternalLink, HelpCircle } from "lucide-react";
import { getGuideBySlug, GUIDES } from "@/lib/guides";
import { serializeJsonLd, SITE_URL } from "@/lib/seo";

export async function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const guide = getGuideBySlug(slug);
  if (!guide) {
    return {
      title: "Guide Not Found",
      robots: { index: false, follow: false },
    };
  }
  const canonicalUrl = `${SITE_URL}/guides/${encodeURIComponent(guide.slug)}`;
  return {
    title: guide.title,
    description: guide.description,
    keywords: guide.keywords,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title: guide.title,
      description: guide.description,
      type: "article",
      url: canonicalUrl,
      publishedTime: guide.publishedAt,
      modifiedTime: guide.updatedAt,
      authors: [guide.authorName],
    },
    twitter: {
      card: "summary_large_image",
      title: guide.title,
      description: guide.description,
    },
  };
}

export default async function GuideDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const guide = getGuideBySlug(slug);
  if (!guide) notFound();

  const pageUrl = `${SITE_URL}/guides/${encodeURIComponent(guide.slug)}`;
  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: guide.title,
    description: guide.description,
    datePublished: guide.publishedAt,
    dateModified: guide.updatedAt,
    author: {
      "@type": "Person",
      name: guide.authorName,
      jobTitle: guide.authorRole,
    },
    publisher: {
      "@type": "Organization",
      name: "LUPIX AI",
      url: `${SITE_URL}/company`,
    },
    mainEntityOfPage: pageUrl,
    keywords: guide.keywords.join(", "),
  };

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: guide.faqs.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: f.answer,
      },
    })),
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Skilly Store", item: `${SITE_URL}/` },
      { "@type": "ListItem", position: 2, name: "Guides", item: `${SITE_URL}/guides` },
      { "@type": "ListItem", position: 3, name: guide.title, item: pageUrl },
    ],
  };

  return (
    <article className="mx-auto max-w-4xl space-y-8 pb-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd([articleJsonLd, faqJsonLd, breadcrumbJsonLd]),
        }}
      />

      <nav className="flex items-center gap-2 text-xs text-slate-400">
        <Link href="/guides" className="inline-flex items-center gap-1 hover:text-white">
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>All Guides</span>
        </Link>
        <span>/</span>
        <span className="truncate text-slate-200">{guide.category}</span>
      </nav>

      <header className="rounded-3xl border border-slate-800 bg-[#111622] p-6 sm:p-9">
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <span className="rounded-full bg-emerald-500/15 px-3 py-1 font-semibold text-emerald-300">
            {guide.category}
          </span>
          <span className="inline-flex items-center gap-1 text-slate-400">
            <Clock className="h-3.5 w-3.5" />
            {guide.readMinutes} min read · Updated {guide.updatedAt}
          </span>
        </div>

        <h1 className="mt-4 text-2xl font-bold leading-snug text-white sm:text-3xl">
          {guide.title}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
          {guide.description}
        </p>
        <p className="mt-4 text-xs text-slate-400">
          Written by <strong className="text-slate-200">{guide.authorName}</strong> (
          {guide.authorRole})
        </p>

        {/* Key Takeaways (AEO / AI Citation Box) */}
        <div className="mt-6 rounded-2xl border border-emerald-500/25 bg-[#0b131b] p-5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
            Key Takeaways
          </h2>
          <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-200 sm:text-sm">
            {guide.keyTakeaways.map((point) => (
              <li key={point} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>
      </header>

      {/* Main Content Sections */}
      <div className="space-y-6">
        {guide.sections.map((section) => (
          <section
            key={section.heading}
            className="space-y-3 rounded-2xl border border-slate-800 bg-[#111622] p-6"
          >
            <h2 className="text-lg font-semibold text-white">{section.heading}</h2>
            {section.paragraphs.map((p) => (
              <p key={p} className="text-sm leading-relaxed text-slate-300">
                {p}
              </p>
            ))}
            {section.bullets && (
              <ul className="space-y-2 pt-1 text-sm leading-relaxed text-slate-300">
                {section.bullets.map((b) => (
                  <li key={b} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}

        {guide.comparisonTable && (
          <section className="rounded-2xl border border-slate-800 bg-[#111622] p-6">
            <h2 className="mb-4 text-lg font-semibold text-white">
              {guide.comparisonTable.caption}
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    {guide.comparisonTable.headers.map((h) => (
                      <th key={h} className="pb-2.5 pr-4 font-semibold">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {guide.comparisonTable.rows.map((row) => (
                    <tr key={row[0]}>
                      {row.map((cell, idx) => (
                        <td
                          key={`${row[0]}-${idx}`}
                          className={`py-3 pr-4 ${
                            idx === 0 ? "font-medium text-white" : "text-slate-300"
                          }`}
                        >
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Verified Skilly Store Links */}
        <section className="rounded-2xl border border-slate-800 bg-[#111622] p-6">
          <h2 className="mb-4 text-lg font-semibold text-white">
            Featured Verified Extensions
          </h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {guide.featuredItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="group rounded-xl border border-slate-800 bg-[#0b0f18] p-4 transition hover:border-emerald-500/40"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-white group-hover:text-emerald-300">
                  <span>{item.label}</span>
                  <ExternalLink className="h-3.5 w-3.5 text-slate-500" />
                </div>
                <p className="mt-1.5 text-xs text-slate-400">{item.note}</p>
              </Link>
            ))}
          </div>
        </section>

        {/* Frequently Asked Questions */}
        <section className="rounded-2xl border border-slate-800 bg-[#111622] p-6">
          <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-white">
            <HelpCircle className="h-4 w-4 text-emerald-400" />
            <span>Frequently Asked Questions</span>
          </h2>
          <div className="space-y-4">
            {guide.faqs.map((faq) => (
              <div
                key={faq.question}
                className="rounded-xl border border-slate-800 bg-[#0b0f18] p-4"
              >
                <h3 className="text-sm font-semibold text-white">{faq.question}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300 sm:text-sm">
                  {faq.answer}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </article>
  );
}
