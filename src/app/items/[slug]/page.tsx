import { notFound } from "next/navigation";
import { getListingBySlug } from "@/lib/db";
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

  return (
    <ListingDetailClient
      initialListing={listing}
      initialReviews={reviews}
    />
  );
}
