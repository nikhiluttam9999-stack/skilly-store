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

  return NextResponse.json({
    ...snapshot,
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
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  if (body.action === "update-config") {
    const updated = await updateMonetizationConfig({
      ...(typeof body.creatorSharePct === "number"
        ? { creatorSharePct: body.creatorSharePct }
        : {}),
      ...(typeof body.sponsorEcpmUsd === "number"
        ? { sponsorEcpmUsd: body.sponsorEcpmUsd }
        : {}),
      ...(typeof body.minPayoutUsd === "number"
        ? { minPayoutUsd: body.minPayoutUsd }
        : {}),
    });
    return NextResponse.json({ monetizationConfig: updated });
  }

  if (body.action === "review-claim") {
    const slug = String(body.slug || "").trim();
    const decision = body.decision === "rejected" ? "rejected" : "verified";
    const claim = await reviewExtensionClaim(slug, decision);
    if (!claim) {
      return NextResponse.json({ error: "Claim not found." }, { status: 404 });
    }
    return NextResponse.json({ claim });
  }

  if (body.action === "mark-paid") {
    const id = String(body.id || "").trim();
    const payout = await markPayoutPaid(id);
    if (!payout) {
      return NextResponse.json({ error: "Payout request not found." }, { status: 404 });
    }
    return NextResponse.json({ payout });
  }

  return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
}
