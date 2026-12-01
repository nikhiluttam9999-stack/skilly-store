"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { TrafficEventType } from "@/lib/types";

function getOrCreateSessionId(): string {
  if (typeof window === "undefined") return "ssr";
  const key = "skilly_sid";
  let sid = window.localStorage.getItem(key);
  if (!sid) {
    sid = `ses-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    window.localStorage.setItem(key, sid);
  }
  return sid;
}

export function trackClientEvent(payload: {
  eventType: TrafficEventType;
  path: string;
  slug?: string;
  query?: string;
}) {
  if (typeof window === "undefined") return;
  const sessionId = getOrCreateSessionId();
  const body = JSON.stringify({
    ...payload,
    sessionId,
    referrer: document.referrer || "",
  });

  if (navigator.sendBeacon) {
    const blob = new Blob([body], { type: "application/json" });
    navigator.sendBeacon("/api/analytics/track", blob);
    return;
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
    trackClientEvent({
      eventType: itemMatch ? "item_view" : "page_view",
      path: pathname,
      slug: itemMatch ? itemMatch[1] : undefined,
    });
  }, [pathname]);

  return null;
}
