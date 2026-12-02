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
  if (/ipad|tablet|(android(?!.*mobi))/i.test(ua)) return "tablet";
  if (/mobi|android|iphone/i.test(ua)) return "mobile";
  return "desktop";
}

function detectBrowser(ua: string): string {
  if (/edg\//i.test(ua)) return "Edge";
  if (/opr\/|opera/i.test(ua)) return "Opera";
  if (/chrome|crios/i.test(ua)) return "Chrome";
  if (/firefox|fxios/i.test(ua)) return "Firefox";
  if (/safari/i.test(ua)) return "Safari";
  return "Other";
}

function cleanString(value: unknown, maxLen: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/[\r\n\t\0]/g, " ").trim().slice(0, maxLen);
}

export async function POST(req: NextRequest) {
  try {
    const body: unknown = await req.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
    }

    const payload = body as Record<string, unknown>;
    const eventType = payload.eventType as TrafficEventType;
    if (typeof eventType !== "string" || !ALLOWED_EVENTS.has(eventType)) {
      return NextResponse.json({ error: "Invalid eventType" }, { status: 400 });
    }

    const ua = req.headers.get("user-agent") || "";
    const rawRef = cleanString(payload.referrer, 300);
    let referrer = "Direct";
    if (rawRef) {
      try {
        const parsed = new URL(rawRef);
        if (parsed.protocol === "http:" || parsed.protocol === "https:") {
          referrer = parsed.hostname || "Direct";
        }
      } catch {
        referrer = rawRef.slice(0, 60);
      }
    }

    const cleanPath = cleanString(payload.path, 160) || "/";
    const cleanSlug = cleanString(payload.slug, 80);
    const cleanQuery = cleanString(payload.query, 80);
    const cleanSessionId = cleanString(payload.sessionId, 64) || "anon";

    const event = recordTrafficEvent({
      eventType,
      path: cleanPath,
      slug: cleanSlug || undefined,
      query: cleanQuery || undefined,
      sessionId: cleanSessionId,
      referrer,
      deviceType: detectDevice(ua),
      browser: detectBrowser(ua),
    });

    return NextResponse.json({ tracked: true, id: event.id }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to track event" }, { status: 500 });
  }
}
