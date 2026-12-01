"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BadgeCheck, Download, Search, Star } from "lucide-react";
import { AgentTarget, ItemType, Listing } from "@/lib/types";
import { ListingCard } from "./ListingCard";
import { trackClientEvent } from "./TrafficTracker";

const TYPES: Array<{ value: "all" | ItemType; label: string }> = [
  { value: "all", label: "All" },
  { value: "skill", label: "Skills" },
  { value: "plugin", label: "Plugins" },
  { value: "mcp", label: "MCP Servers" },
  { value: "artifact", label: "Artifacts" },
];

const AGENTS: Array<"all" | AgentTarget> = [
  "all",
  "Antigravity",
  "Claude Code",
  "Cursor",
  "Gemini CLI",
  "Codex",
  "Windsurf",
];

export function StorefrontClient({
  initialListings,
}: {
  initialListings: Listing[];
}) {
  const [query, setQuery] = useState("");
  const [selectedType, setSelectedType] = useState<"all" | ItemType>("all");
  const [selectedAgent, setSelectedAgent] = useState<"all" | AgentTarget>("all");

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) return;
    const timer = setTimeout(() => {
      trackClientEvent({
        eventType: "search",
        path: "/",
        query: trimmed,
      });
    }, 700);
    return () => clearTimeout(timer);
  }, [query]);

  const adsenseClient = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID;

  const featured = useMemo(
    () => initialListings.filter((l) => l.isFeatured).slice(0, 3),
    [initialListings]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return initialListings
      .filter((item) => {
        if (selectedType !== "all" && item.itemType !== selectedType) return false;
        if (selectedAgent !== "all" && !item.compatibleAgents.includes(selectedAgent))
          return false;
        if (!q) return true;
        return (
          item.name.toLowerCase().includes(q) ||
          item.tagline.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.tags.some((t) => t.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => b.installCount - a.installCount);
  }, [initialListings, query, selectedType, selectedAgent]);

  return (
    <div className="space-y-8">
      {/* Clean Play Store Search & Filter Bar */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search skills, plugins, MCPs & artifacts..."
              className="w-full rounded-2xl border border-slate-800 bg-[#111622] py-3 pl-11 pr-4 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              aria-label="Filter by AI tool"
              value={selectedAgent}
              onChange={(e) => setSelectedAgent(e.target.value as "all" | AgentTarget)}
              className="rounded-xl border border-slate-800 bg-[#111622] px-3 py-3 text-xs font-medium text-slate-200 focus:border-emerald-500 focus:outline-none"
            >
              {AGENTS.map((ag) => (
                <option key={ag} value={ag}>
                  {ag === "all" ? "All AI Tools" : ag}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {TYPES.map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => setSelectedType(t.value)}
              className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
                selectedType === t.value
                  ? "bg-emerald-500 text-slate-950 font-semibold"
                  : "bg-[#111622] text-slate-300 ring-1 ring-slate-800 hover:bg-slate-800 hover:text-white"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </section>

      {/* Recommended / Featured Row */}
      {featured.length > 0 && !query && selectedType === "all" && (
        <section className="space-y-3">
          <h2 className="text-base font-semibold text-white">Recommended for you</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {featured.map((item) => (
              <Link
                key={item.id}
                href={`/items/${item.slug}`}
                className="group flex flex-col justify-between rounded-2xl border border-slate-800 bg-gradient-to-br from-[#141b2d] to-[#0f1420] p-5 transition hover:border-emerald-500/40"
              >
                <div>
                  <div className="mb-2 flex items-center justify-between text-xs text-slate-400">
                    <span className="uppercase tracking-wide text-emerald-400">
                      {item.itemType}
                    </span>
                    {item.isVerified && (
                      <BadgeCheck className="h-4 w-4 text-sky-400" />
                    )}
                  </div>
                  <h3 className="text-base font-semibold text-white group-hover:text-emerald-300">
                    {item.name}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-300">
                    {item.tagline}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
                  <span className="inline-flex items-center gap-1 text-amber-300">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {item.ratingAvg.toFixed(1)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Download className="h-3.5 w-3.5" />
                    {item.installCount.toLocaleString()}
                  </span>
                  <span className="font-medium text-emerald-300">
                    {item.pricingModel === "free" ? "Free" : `$${item.priceUsd}`}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Main Catalog Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-white">
            Top Extensions{" "}
            <span className="ml-1 text-xs font-normal text-slate-400">
              ({filtered.length})
            </span>
          </h2>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-800 bg-[#111622] p-10 text-center">
            <p className="text-sm text-slate-300">
              No extensions matched your search.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSelectedType("all");
                setSelectedAgent("all");
              }}
              className="mt-3 rounded-xl bg-slate-800 px-4 py-2 text-xs font-medium text-emerald-300 hover:bg-slate-700"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((item) => (
              <ListingCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </section>

      {/* Non-intrusive Google AdSense Footer Banner (only renders when configured) */}
      {adsenseClient && (
        <section className="rounded-2xl border border-slate-800/80 bg-[#0d111a] p-4">
          <ins
            className="adsbygoogle block min-h-[90px]"
            style={{ display: "block" }}
            data-ad-client={adsenseClient}
            data-ad-slot="storefront-bottom"
            data-ad-format="horizontal"
            data-full-width-responsive="true"
          />
        </section>
      )}
    </div>
  );
}
