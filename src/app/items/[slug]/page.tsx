import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDeviceCompatibility } from "@/lib/compatibility";
import { getListingBySlug, getSuggestedListings } from "@/lib/db";
import { fetchAuthenticDocsFromGitHubUrl } from "@/lib/github";
import {
  getClaimBySlug,
  getCustomListingBySlugPersistent,
  getMonetizationConfig,
  getPersistentAdSlots,
} from "@/lib/monetization";
import { NPM_PACKAGE_URL, serializeJsonLd, SITE_URL } from "@/lib/seo";
import type { ItemType, Listing } from "@/lib/types";
import { ListingDetailClient } from "@/components/ListingDetailClient";

export const dynamic = "force-dynamic";

const ITEM_TYPE_LABELS: Record<ItemType, string> = {
  skill: "AI Skill",
  mcp: "MCP Server",
  plugin: "Plugin",
  artifact: "Artifact",
};

function clampDescription(text: string, maxLength = 160): string {
  if (text.length <= maxLength) return text;
  const truncated = text.slice(0, maxLength - 3);
  const lastSpace = truncated.lastIndexOf(" ");
  return `${(lastSpace > 90 ? truncated.slice(0, lastSpace) : truncated).trimEnd()}...`;
}

function buildListingDescription(listing: Listing, typeLabel: string): string {
  const primary = (listing.tagline || listing.description || "")
    .replace(/\s+/g, " ")
    .trim();
  if (!primary) {
    return `${listing.name} — Verified ${typeLabel} in ${listing.category} on Skilly Store.`;
  }
  if (primary.length < 100) {
    const suffix = ` (${typeLabel} · ${listing.category} · Trust ${listing.trustGrade})`;
    if (primary.length + suffix.length <= 160) {
      return `${primary}${suffix}`;
    }
  }
  return clampDescription(primary, 160);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const local = getListingBySlug(slug);
  const listing = local.listing || (await getCustomListingBySlugPersistent(slug));

  if (!listing) {
    return {
      title: "Extension Not Found — Skilly Store",
      description:
        "The requested AI skill, plugin, MCP server, or artifact could not be found on Skilly Store.",
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const typeLabel = ITEM_TYPE_LABELS[listing.itemType] || "AI Extension";
  const title = `${listing.name} — ${typeLabel} | Skilly Store`;
  const description = buildListingDescription(listing, typeLabel);
  const url = `${SITE_URL}/items/${encodeURIComponent(listing.slug)}`;

  return {
    title: { absolute: title },
    description,
    keywords: [
      listing.name,
      typeLabel,
      listing.category,
      ...listing.tags,
      ...listing.compatibleAgents,
      "Skilly Store",
    ],
    alternates: {
      canonical: url,
    },
    openGraph: {
      title,
      description,
      type: "website",
      url,
      siteName: "Skilly Store",
      images: [
        {
          url: `${SITE_URL}/opengraph-image`,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [`${SITE_URL}/opengraph-image`],
    },
  };
}

export default async function ListingDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const local = getListingBySlug(slug);
  const listing = local.listing || (await getCustomListingBySlugPersistent(slug));
  const reviews = local.reviews;
  if (!listing) {
    notFound();
  }

  let hydratedListing = listing;
  if (
    listing.id.startsWith("lst-cat-") &&
    listing.githubUrl &&
    listing.readmeMarkdown.length < 700
  ) {
    const remoteDocs = await fetchAuthenticDocsFromGitHubUrl(
      listing.githubUrl,
      listing.itemType
    );
    if (remoteDocs) {
      hydratedListing = { ...listing, readmeMarkdown: remoteDocs };
    }
  }

  const [adSlots, claim, monetizationConfig] = await Promise.all([
    getPersistentAdSlots(),
    getClaimBySlug(listing.slug),
    getMonetizationConfig(),
  ]);
  const installSponsorSlot =
    adSlots.find((s) => s.placement === "install") ||
    adSlots.find((s) => s.mode === "sponsor") ||
    null;
  const detailAdSlot = adSlots.find((s) => s.placement === "detail") || null;
  const suggestedListings = getSuggestedListings(listing, 6);
  const compat = getDeviceCompatibility(hydratedListing);
  const canonicalUrl = `${SITE_URL}/items/${encodeURIComponent(hydratedListing.slug)}`;
  const typeLabel = ITEM_TYPE_LABELS[hydratedListing.itemType] || "AI Extension";

  const softwareJsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: hydratedListing.name,
    description:
      hydratedListing.tagline || hydratedListing.description.slice(0, 240),
    applicationCategory: `${hydratedListing.category} · ${typeLabel}`,
    operatingSystem: compat.platforms.join(", "),
    url: canonicalUrl,
    installUrl: NPM_PACKAGE_URL,
    codeRepository: hydratedListing.githubUrl || undefined,
    license: hydratedListing.license,
    dateModified: hydratedListing.updatedAt,
    datePublished: hydratedListing.createdAt,
    author: {
      "@type": "Person",
      name: hydratedListing.authorName || hydratedListing.authorHandle,
    },
    offers: {
      "@type": "Offer",
      price:
        hydratedListing.pricingModel === "free"
          ? "0"
          : String(hydratedListing.priceUsd || 0),
      priceCurrency: "USD",
      availability: "https://schema.org/InStock",
    },
    interactionStatistic: {
      "@type": "InteractionCounter",
      interactionType: "https://schema.org/DownloadAction",
      userInteractionCount: hydratedListing.installCount,
    },
  };

  if (hydratedListing.ratingCount > 0) {
    softwareJsonLd.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: hydratedListing.ratingAvg,
      ratingCount: hydratedListing.ratingCount,
      bestRating: 5,
      worstRating: 1,
    };
  }

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Skilly Store", item: `${SITE_URL}/` },
      {
        "@type": "ListItem",
        position: 2,
        name: hydratedListing.category,
        item: `${SITE_URL}/?category=${encodeURIComponent(hydratedListing.category)}`,
      },
      { "@type": "ListItem", position: 3, name: hydratedListing.name, item: canonicalUrl },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd([softwareJsonLd, breadcrumbJsonLd]),
        }}
      />
      <ListingDetailClient
        initialListing={hydratedListing}
        initialReviews={reviews}
        suggestedListings={suggestedListings}
        installSponsorSlot={installSponsorSlot}
        detailAdSlot={detailAdSlot}
        verifiedCreatorHandle={
          claim && claim.status === "verified" ? claim.ownerHandle : null
        }
        creatorSharePct={monetizationConfig.creatorSharePct}
      />
    </>
  );
}
