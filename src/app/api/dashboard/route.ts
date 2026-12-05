import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getDashboardSnapshot } from "@/lib/db";
import {
  getMonetizationConfig,
  getPersistentAdSlots,
  listAllClaims,
  listLedgerEntries,
  listPayoutRequests,
  markPayoutPaid,
  reviewExtensionClaim,
  updateMonetizationConfig,
} from "@/lib/monetization";
import {
  isExternalUserStoreConfigured,
  listStoredUsers,
} from "@/lib/user-store";

export async function GET() {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json(
      { error: "Admin authentication required." },
      { status: user ? 403 : 401 }
    );
  }

  const snapshot = getDashboardSnapshot();
  const [
    users,
    adSlots,
    monetizationConfig,
    creatorClaims,
    creatorLedger,
    payoutRequests,
  ] = await Promise.all([
    listStoredUsers(),
    getPersistentAdSlots(),
    getMonetizationConfig(),
    listAllClaims(),
    listLedgerEntries(),
    listPayoutRequests(),
  ]);

  const sponsorMonthlyUsd = Number(
    adSlots
      .filter((s) => s.mode === "sponsor")
      .reduce((sum, s) => sum + s.monthlyPriceUsd, 0)
      .toFixed(2)
  );
  const estimatedAdsenseUsd = Number(
    adSlots
      .filter((s) => s.mode === "adsense")
      .reduce((sum, s) => sum + (s.impressions / 1000) * s.estimatedCpmUsd, 0)
      .toFixed(2)
  );

  return NextResponse.json({
    ...snapshot,
    metrics: {
      ...snapshot.metrics,
      sponsorMonthlyUsd,
      estimatedAdsenseUsd,
    },
    adSlots,
    users,
    externalUserStoreConfigured: isExternalUserStoreConfigured(),
    monetizationConfig,
    creatorClaims,
    creatorLedger,
    payoutRequests,
  });
}

export async function PATCH(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json(
      { error: "Admin authentication required." },
      { status: user ? 403 : 401 }
    );
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  if (body.action === "update-config") {
    const patch: {
      creatorSharePct?: number;
      sponsorEcpmUsd?: number;
      minPayoutUsd?: number;
    } = {};
    if (typeof body.creatorSharePct === "number" && Number.isFinite(body.creatorSharePct)) {
      patch.creatorSharePct = body.creatorSharePct;
    }
    if (typeof body.sponsorEcpmUsd === "number" && Number.isFinite(body.sponsorEcpmUsd)) {
      patch.sponsorEcpmUsd = body.sponsorEcpmUsd;
    }
    if (typeof body.minPayoutUsd === "number" && Number.isFinite(body.minPayoutUsd)) {
      patch.minPayoutUsd = body.minPayoutUsd;
    }
    if (Object.keys(patch).length === 0) {
      return NextResponse.json(
        { error: "At least one valid numeric config field is required." },
        { status: 400 }
      );
    }
    const updated = await updateMonetizationConfig(patch);
    return NextResponse.json({ monetizationConfig: updated });
  }

  if (body.action === "review-claim") {
    const slug = typeof body.slug === "string" ? body.slug.trim() : "";
    if (!slug) {
      return NextResponse.json({ error: "Claim slug is required." }, { status: 400 });
    }
    if (body.decision !== "verified" && body.decision !== "rejected") {
      return NextResponse.json(
        { error: "Decision must be 'verified' or 'rejected'." },
        { status: 400 }
      );
    }
    const claim = await reviewExtensionClaim(slug, body.decision);
    if (!claim) {
      return NextResponse.json({ error: "Claim not found." }, { status: 404 });
    }
    return NextResponse.json({ claim });
  }

  if (body.action === "mark-paid") {
    const id = typeof body.id === "string" ? body.id.trim() : "";
    if (!id) {
      return NextResponse.json({ error: "Payout id is required." }, { status: 400 });
    }
    const payout = await markPayoutPaid(id);
    if (!payout) {
      return NextResponse.json({ error: "Payout request not found." }, { status: 404 });
    }
    return NextResponse.json({ payout });
  }

  return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
}
