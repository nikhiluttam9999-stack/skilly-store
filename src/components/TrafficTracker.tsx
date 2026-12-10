"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { TrafficEventType } from "@/lib/types";

let memoryFallbackSid: string | null = null;

function getOrCreateSessionId(): string {
  if (typeof window === "undefined") return "ssr";
  const key = "skilly_sid";
  try {
    let sid = window.localStorage.getItem(key);
    if (!sid) {
      sid = `ses-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
      window.localStorage.setItem(key, sid);
    }
    return sid;
  } catch {
    if (!memoryFallbackSid) {
      memoryFallbackSid = `ses-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    }
    return memoryFallbackSid;
  }
}

export function hasAnalyticsConsent(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem("skilly_consent") === "all";
  } catch {
    return false;
  }
}

export function trackClientEvent(payload: {
  eventType: TrafficEventType;
  path: string;
  slug?: string;
  query?: string;
}) {
  if (typeof window === "undefined" || !hasAnalyticsConsent()) return;
  const sessionId = getOrCreateSessionId();
  const body = JSON.stringify({
    ...payload,
    sessionId,
    referrer: document.referrer || "",
  });

  if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
    const blob = new Blob([body], { type: "application/json" });
    if (navigator.sendBeacon("/api/analytics/track", blob)) {
      return;
    }
  }

  fetch("/api/analytics/track", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    keepalive: true,
  }).catch(() => {});
}

export function TrafficTracker() {
  const pathname = usePathname();
  const lastTrackedRef = useRef<string | null>(null);

  useEffect(() => {
    if (!pathname || lastTrackedRef.current === pathname) return;
    lastTrackedRef.current = pathname;

    const itemMatch = pathname.match(/^\/items\/([^/]+)$/);
    let slug: string | undefined;
    if (itemMatch) {
      try {
        slug = decodeURIComponent(itemMatch[1]);
      } catch {
        slug = itemMatch[1];
      }
    }
    trackClientEvent({
      eventType: itemMatch ? "item_view" : "page_view",
      path: pathname,
      slug,
    });
  }, [pathname]);

  return null;
}
