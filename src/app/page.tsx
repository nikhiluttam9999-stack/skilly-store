import { getListingSummaries } from "@/lib/db";
import { StorefrontClient } from "@/components/StorefrontClient";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const params = await searchParams;
  const listings = getListingSummaries();

  return (
    <StorefrontClient
      initialListings={listings}
      initialCategory={params.category || "all"}
    />
  );
}
