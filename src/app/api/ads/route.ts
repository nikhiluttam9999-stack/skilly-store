import { NextRequest, NextResponse } from "next/server";
import { getClientIp, getSessionUser } from "@/lib/auth";
import {
  getPersistentAdSlots,
  trackPersistentAdEvent,
  updatePersistentAdSlot,
} from "@/lib/monetization";
import { checkAuthRateLimit } from "@/lib/user-store";

export async function GET() {
  const slots = await getPersistentAdSlots();
  return NextResponse.json(
    { slots },
    {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      },
    }
  );
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body || !body.id || (body.event !== "impression" && body.event !== "click")) {
    return NextResponse.json({ error: "Invalid ad event" }, { status: 400 });
  }

  const origin = req.headers.get("origin");
  const referer = req.headers.get("referer");
  const host = req.headers.get("host");
  const sourceHeader = origin || referer;
  if (!host || !sourceHeader) {
    return NextResponse.json({ error: "Same-origin header required" }, { status: 403 });
  }
  try {
    const parsedHost = new URL(sourceHeader).host;
    if (parsedHost !== host) {
      return NextResponse.json({ error: "Cross-origin ad event rejected" }, { status: 403 });
    }
  } catch {
    return NextResponse.json({ error: "Invalid origin header" }, { status: 403 });
  }

  const ip = getClientIp(req);
  const slotId = String(body.id).slice(0, 64);
  const limit = await checkAuthRateLimit(`ad:${ip}:${slotId}:${body.event}`, 6, 300);
  if (!limit.allowed) {
    return NextResponse.json({ ok: true, throttled: true });
  }

  const slot = await trackPersistentAdEvent(slotId, body.event);
  if (!slot) {
    return NextResponse.json({ error: "Slot not found" }, { status: 404 });
  }
  return NextResponse.json({ slot });
}

export async function PATCH(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json(
      { error: "Admin required" },
      { status: user ? 403 : 401 }
    );
  }
  const body = await req.json().catch(() => null);
  if (!body || !body.id) {
    return NextResponse.json({ error: "Slot id is required" }, { status: 400 });
  }
  const slot = await updatePersistentAdSlot(String(body.id), {
    ...(body.mode === "adsense" || body.mode === "sponsor" ? { mode: body.mode } : {}),
    ...(typeof body.sponsorTitle === "string"
      ? { sponsorTitle: body.sponsorTitle }
      : {}),
    ...(typeof body.sponsorTagline === "string"
      ? { sponsorTagline: body.sponsorTagline }
      : {}),
    ...(typeof body.sponsorCta === "string" ? { sponsorCta: body.sponsorCta } : {}),
    ...(typeof body.sponsorUrl === "string" ? { sponsorUrl: body.sponsorUrl } : {}),
    ...(typeof body.sponsorBadge === "string"
      ? { sponsorBadge: body.sponsorBadge }
      : {}),
    ...(typeof body.monthlyPriceUsd === "number"
      ? { monthlyPriceUsd: body.monthlyPriceUsd }
      : {}),
    ...(typeof body.estimatedCpmUsd === "number"
      ? { estimatedCpmUsd: body.estimatedCpmUsd }
      : {}),
  });
  if (!slot) {
    return NextResponse.json({ error: "Slot not found" }, { status: 404 });
  }
  return NextResponse.json({ slot });
}
