import { notFound } from "next/navigation";
import { getListingBySlug, getSuggestedListings } from "@/lib/db";
import { fetchAuthenticDocsFromGitHubUrl } from "@/lib/github";
import { ListingDetailClient } from "@/components/ListingDetailClient";

export const dynamic = "force-dynamic";

export default async function ListingDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { listing, reviews } = getListingBySlug(slug);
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

  const suggestedListings = getSuggestedListings(listing, 6);

  return (
    <ListingDetailClient
      initialListing={hydratedListing}
      initialReviews={reviews}
      suggestedListings={suggestedListings}
    />
  );
}
