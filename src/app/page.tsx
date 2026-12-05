import { getListingSummaries } from "@/lib/db";
import {
  getPersistentAdSlots,
  listCustomListingsPersistent,
} from "@/lib/monetization";
import { ListingSummary } from "@/lib/types";
import { StorefrontClient } from "@/components/StorefrontClient";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const params = await searchParams;
  const baseListings = getListingSummaries();
  const [customListings, adSlots] = await Promise.all([
    listCustomListingsPersistent(),
    getPersistentAdSlots(),
  ]);

  const seen = new Set(baseListings.map((l) => l.slug));
  const customSummaries: ListingSummary[] = customListings
    .filter((c) => !seen.has(c.slug))
    .map(
      ({ readmeMarkdown: _r, securityFlags: _s, installCommands: _i, ...summary }) => {
        void _r;
        void _s;
        void _i;
        return summary;
      }
    );

  const listings = [...customSummaries, ...baseListings];

  return (
    <StorefrontClient
      initialListings={listings}
      initialCategory={params.category || "all"}
      adSlots={adSlots}
    />
  );
}
