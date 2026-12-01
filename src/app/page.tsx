import { getAllListings } from "@/lib/db";
import { StorefrontClient } from "@/components/StorefrontClient";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const listings = getAllListings();

  return <StorefrontClient initialListings={listings} />;
}
