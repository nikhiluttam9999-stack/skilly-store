import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import {
  getPersistentAdSlots,
  trackPersistentAdEvent,
  updatePersistentAdSlot,
} from "@/lib/monetization";

export async function GET() {
  const slots = await getPersistentAdSlots();
  return NextResponse.json({ slots });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body || !body.id || (body.event !== "impression" && body.event !== "click")) {
    return NextResponse.json({ error: "Invalid ad event" }, { status: 400 });
  }
  const slot = await trackPersistentAdEvent(String(body.id), body.event);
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
