import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getListingBySlug, getSuggestedListings } from "@/lib/db";
import { fetchAuthenticDocsFromGitHubUrl } from "@/lib/github";
import {
  getClaimBySlug,
  getCustomListingBySlugPersistent,
  getMonetizationConfig,
  getPersistentAdSlots,
} from "@/lib/monetization";
import type { ItemType, Listing } from "@/lib/types";
import { ListingDetailClient } from "@/components/ListingDetailClient";

export const dynamic = "force-dynamic";

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://skilly-store.vercel.app"
).replace(/\/+$/, "");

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
    title,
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
    },
    twitter: {
      card: "summary",
      title,
      description,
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

  return (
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
  );
}
