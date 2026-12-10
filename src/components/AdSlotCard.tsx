"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Megaphone } from "lucide-react";
import { AdSlot } from "@/lib/types";

function isSafeHref(url: string): boolean {
  return (
    url.startsWith("https://") ||
    url.startsWith("http://") ||
    (url.startsWith("/") && !url.startsWith("//"))
  );
}

function hasSponsorConsent(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem("skilly_consent") === "all";
  } catch {
    return false;
  }
}

export function AdSlotCard({ slot }: { slot: AdSlot }) {
  const trackedRef = useRef(false);
  const [consentAll, setConsentAll] = useState(false);
  const adsenseClient = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID;
  const isFundedSponsor =
    slot.monthlyPriceUsd > 0 && slot.sponsorUrl.startsWith("http") && isSafeHref(slot.sponsorUrl);
  const hiddenForPublic =
    slot.mode === "adsense"
      ? !adsenseClient || !consentAll
      : !isFundedSponsor;

  useEffect(() => {
    setConsentAll(hasSponsorConsent());
    const onChange = () => setConsentAll(hasSponsorConsent());
    window.addEventListener("skilly-consent-changed", onChange);
    return () => window.removeEventListener("skilly-consent-changed", onChange);
  }, []);

  useEffect(() => {
    if (hiddenForPublic || trackedRef.current || !hasSponsorConsent()) return;
    trackedRef.current = true;
    fetch("/api/ads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: slot.id, event: "impression" }),
    }).catch(() => {});
  }, [hiddenForPublic, slot.id, consentAll]);

  if (hiddenForPublic) {
    return null;
  }

  const handleClick = () => {
    fetch("/api/ads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: slot.id, event: "click" }),
    }).catch(() => {});
  };

  if (slot.mode === "adsense" && adsenseClient) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-[#0e131e] p-4">
        <div className="mb-2 flex items-center justify-between text-[11px] uppercase tracking-wider text-slate-500">
          <span>Sponsored</span>
          <span>Ad</span>
        </div>
        <ins
          className="adsbygoogle block min-h-[120px] rounded-xl bg-slate-900/60"
          style={{ display: "block" }}
          data-ad-client={adsenseClient}
          data-ad-slot={slot.id}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      </div>
    );
  }

  const isExternal = slot.sponsorUrl.startsWith("http");

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-indigo-500/25 bg-gradient-to-br from-indigo-950/35 via-[#111624] to-slate-900 p-5">
      <div>
        <div className="mb-3 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-indigo-300 ring-1 ring-indigo-500/30">
            <Megaphone className="h-3 w-3" />
            {slot.sponsorBadge || "Featured"}
          </span>
        </div>

        <h4 className="mb-1.5 text-base font-semibold text-white">
          {slot.sponsorTitle}
        </h4>
        <p className="mb-4 text-sm leading-relaxed text-slate-300">
          {slot.sponsorTagline}
        </p>
      </div>

      {isExternal ? (
        <a
          href={slot.sponsorUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={handleClick}
          className="inline-flex w-fit items-center gap-1.5 rounded-xl bg-indigo-500 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-400"
        >
          <span>{slot.sponsorCta}</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </a>
      ) : (
        <Link
          href={slot.sponsorUrl}
          onClick={handleClick}
          className="inline-flex w-fit items-center gap-1.5 rounded-xl bg-indigo-500 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-400"
        >
          <span>{slot.sponsorCta}</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      )}
    </div>
  );
}
