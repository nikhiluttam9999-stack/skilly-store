import { NextRequest, NextResponse } from "next/server";
import { recordTrafficEvent } from "@/lib/db";
import { DeviceType, TrafficEventType } from "@/lib/types";

const ALLOWED_EVENTS = new Set<TrafficEventType>([
  "page_view",
  "item_view",
  "install",
  "download",
  "search",
]);

function detectDevice(ua: string): DeviceType {
  if (/ipad|tablet/i.test(ua)) return "tablet";
  if (/mobi|android|iphone/i.test(ua)) return "mobile";
  return "desktop";
}

function detectBrowser(ua: string): string {
  if (/edg\//i.test(ua)) return "Edge";
  if (/chrome|crios/i.test(ua)) return "Chrome";
  if (/firefox|fxios/i.test(ua)) return "Firefox";
  if (/safari/i.test(ua)) return "Safari";
  return "Other";
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const eventType = body.eventType as TrafficEventType;
    if (!ALLOWED_EVENTS.has(eventType)) {
      return NextResponse.json({ error: "Invalid eventType" }, { status: 400 });
    }

    const ua = req.headers.get("user-agent") || "";
    const rawRef = String(body.referrer || "").trim();
    let referrer = "Direct";
    if (rawRef) {
      try {
        referrer = new URL(rawRef).hostname || "Direct";
      } catch {
        referrer = rawRef.slice(0, 60);
      }
    }

    const event = recordTrafficEvent({
      eventType,
      path: String(body.path || "/").slice(0, 160),
      slug: body.slug ? String(body.slug).slice(0, 80) : undefined,
      query: body.query ? String(body.query).slice(0, 80) : undefined,
      sessionId: body.sessionId ? String(body.sessionId).slice(0, 64) : "anon",
      referrer,
      deviceType: detectDevice(ua),
      browser: detectBrowser(ua),
    });

    return NextResponse.json({ tracked: true, id: event.id }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to track event" }, { status: 500 });
  }
}
