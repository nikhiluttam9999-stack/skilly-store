import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import {
  getMonetizationConfig,
  getPayoutProfile,
  listAllClaims,
  listLedgerEntries,
  listPayoutRequests,
  requestCreatorPayout,
  requestExtensionClaim,
  savePayoutProfile,
} from "@/lib/monetization";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: "Sign in required to access Creator Studio." },
      { status: 401 }
    );
  }

  const email = user.email.trim().toLowerCase();
  const [config, allClaims, allLedger, profile, allPayouts] = await Promise.all([
    getMonetizationConfig(),
    listAllClaims(),
    listLedgerEntries(),
    getPayoutProfile(email),
    listPayoutRequests(),
  ]);

  const claims = allClaims.filter((c) => c.ownerEmail === email);
  const ledger = allLedger.filter((l) => l.ownerEmail === email);
  const payouts = allPayouts.filter((p) => p.ownerEmail === email);

  const qualifiedInstalls = ledger.reduce((s, l) => s + l.qualifiedInstalls, 0);
  const sponsorViews = ledger.reduce((s, l) => s + l.sponsorViews, 0);
  const grossPoolUsd = Number(
    ledger.reduce((s, l) => s + l.grossPoolUsd, 0).toFixed(4)
  );
  const creatorShareUsd = Number(
    ledger.reduce((s, l) => s + l.creatorShareUsd, 0).toFixed(4)
  );
  const platformShareUsd = Number(
    ledger.reduce((s, l) => s + l.platformShareUsd, 0).toFixed(4)
  );
  const committedUsd = Number(
    payouts.reduce((s, p) => s + p.amountUsd, 0).toFixed(4)
  );
  const availableUsd = Number(Math.max(0, creatorShareUsd - committedUsd).toFixed(4));

  return NextResponse.json({
    user,
    config,
    claims,
    ledger,
    profile,
    payouts,
    totals: {
      verifiedExtensions: claims.filter((c) => c.status === "verified").length,
      pendingClaims: claims.filter((c) => c.status === "pending").length,
      qualifiedInstalls,
      sponsorViews,
      grossPoolUsd,
      creatorShareUsd,
      platformShareUsd,
      committedUsd,
      availableUsd,
    },
  });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: "Sign in required." },
      { status: 401 }
    );
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  if (body.action === "claim") {
    const slug = typeof body.slug === "string" ? body.slug.trim() : "";
    const rawHandle = typeof body.handle === "string" ? body.handle.trim() : "";
    const handle = (rawHandle || user.handle || "").replace(/^@/, "").slice(0, 64);
    const res = await requestExtensionClaim({
      slug,
      ownerEmail: user.email,
      ownerHandle: handle,
    });
    if (res.error) {
      return NextResponse.json({ error: res.error }, { status: 400 });
    }
    return NextResponse.json({ claim: res.claim }, { status: 201 });
  }

  if (body.action === "save-profile") {
    const payoutMethod = body.payoutMethod === "paypal" ? "paypal" : "upi";
    const payoutDestination =
      typeof body.payoutDestination === "string"
        ? body.payoutDestination.trim()
        : "";
    if (!payoutDestination || payoutDestination.length < 4 || payoutDestination.length > 120) {
      return NextResponse.json(
        { error: "Please enter a valid UPI ID or PayPal email." },
        { status: 400 }
      );
    }
    if (
      payoutMethod === "paypal" &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payoutDestination)
    ) {
      return NextResponse.json(
        { error: "Please enter a valid PayPal email address." },
        { status: 400 }
      );
    }
    if (
      payoutMethod === "upi" &&
      !/^[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9.-]{2,64}$/.test(payoutDestination)
    ) {
      return NextResponse.json(
        { error: "Please enter a valid UPI ID (e.g. yourname@okicici)." },
        { status: 400 }
      );
    }

    const profile = await savePayoutProfile({
      email: user.email,
      handle: user.handle,
      payoutMethod,
      payoutDestination,
    });
    return NextResponse.json({ profile });
  }

  if (body.action === "request-payout") {
    const res = await requestCreatorPayout({
      email: user.email,
      handle: user.handle,
    });
    if (res.error) {
      return NextResponse.json({ error: res.error }, { status: 400 });
    }
    return NextResponse.json({ payout: res.payout }, { status: 201 });
  }

  return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
}
