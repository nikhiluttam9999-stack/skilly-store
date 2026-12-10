"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  Check,
  Copy,
  Download,
  Laptop,
  Layers,
  Search,
  ShieldCheck,
  Smartphone,
  Star,
  Terminal,
} from "lucide-react";
import {
  detectViewerDevice,
  getDeviceCompatibility,
  ViewerDevice,
} from "@/lib/compatibility";
import { AdSlot, AgentTarget, ItemType, ListingSummary } from "@/lib/types";
import { AdSlotCard } from "./AdSlotCard";
import { ListingCard } from "./ListingCard";
import { trackClientEvent } from "./TrafficTracker";

const TYPES: Array<{ value: "all" | ItemType; label: string }> = [
  { value: "all", label: "All" },
  { value: "skill", label: "Skills" },
  { value: "mcp", label: "MCP Servers" },
  { value: "plugin", label: "Plugins" },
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

const PAGE_SIZE = 24;

export function StorefrontClient({
  initialListings,
  totalCatalogCount,
  initialCategories,
  initialCategory = "all",
  initialQuery = "",
  adSlots = [],
}: {
  initialListings: ListingSummary[];
  totalCatalogCount?: number;
  initialCategories?: string[];
  initialCategory?: string;
  initialQuery?: string;
  adSlots?: AdSlot[];
}) {
  const [listings, setListings] = useState<ListingSummary[]>(initialListings);
  const [fullCatalogLoaded, setFullCatalogLoaded] = useState(
    !totalCatalogCount || initialListings.length >= totalCatalogCount
  );
  const [query, setQuery] = useState(initialQuery);
  const [selectedType, setSelectedType] = useState<"all" | ItemType>("all");
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [selectedAgent, setSelectedAgent] = useState<"all" | AgentTarget>("all");
  const [selectedDevice, setSelectedDevice] = useState<"all" | "laptop" | "mobile">(
    "all"
  );
  const [auditedOnly, setAuditedOnly] = useState(false);
  const [copiedQuickstart, setCopiedQuickstart] = useState(false);
  const [copiedRemoteMcp, setCopiedRemoteMcp] = useState(false);
  const [detectedDevice, setDetectedDevice] = useState<ViewerDevice>("laptop");
  const [sortBy, setSortBy] = useState<
    "recommended" | "newest" | "stars" | "downloads" | "alpha"
  >("recommended");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    setDetectedDevice(detectViewerDevice());
    try {
      const sp = new URLSearchParams(window.location.search);
      const qCat = sp.get("category")?.trim();
      const qSearch = sp.get("q")?.trim();
      if (qCat) setSelectedCategory(qCat);
      if (qSearch) setQuery(qSearch);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    setListings(initialListings);
  }, [initialListings]);

  // Lazily hydrate full catalog after fast SSR paint so search & Load More cover all 2,524+ items
  useEffect(() => {
    if (fullCatalogLoaded) return;
    let active = true;
    const loadFullCatalog = async () => {
      try {
        const res = await fetch("/api/items?summary=1");
        if (!res.ok) return;
        const data = (await res.json()) as { items?: ListingSummary[] };
        if (active && Array.isArray(data.items) && data.items.length > 0) {
          setListings(data.items);
          setFullCatalogLoaded(true);
        }
      } catch {
        // Keep initial SSR listings on network failure
      }
    };
    const timer = setTimeout(loadFullCatalog, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [fullCatalogLoaded]);

  // Sync selectedCategory & query when props change via client navigation
  useEffect(() => {
    setSelectedCategory(initialCategory);
  }, [initialCategory]);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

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

  // Reset pagination whenever filters change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [query, selectedType, selectedCategory, selectedAgent, selectedDevice, auditedOnly, sortBy]);

  const categories = useMemo(() => {
    if (selectedType === "all" && initialCategories && initialCategories.length > 0 && !fullCatalogLoaded) {
      return initialCategories;
    }
    const map = new Map<string, number>();
    for (const item of listings) {
      if (selectedType !== "all" && item.itemType !== selectedType) continue;
      map.set(item.category, (map.get(item.category) || 0) + 1);
    }
    return [...map.entries()].sort((a, b) => b[1] - a[1]).map(([cat]) => cat);
  }, [listings, initialCategories, fullCatalogLoaded, selectedType]);

  const featured = useMemo(
    () => listings.filter((l) => l.isFeatured).slice(0, 3),
    [listings]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = listings.filter((item) => {
      if (selectedType !== "all" && item.itemType !== selectedType) return false;
      if (selectedCategory !== "all" && item.category !== selectedCategory)
        return false;
      if (selectedAgent !== "all" && !item.compatibleAgents.includes(selectedAgent))
        return false;
      if (auditedOnly && item.trustGrade !== "A+" && item.trustGrade !== "A")
        return false;
      if (selectedDevice === "mobile" && !getDeviceCompatibility(item).mobileCompatible)
        return false;
      if (selectedDevice === "laptop" && !getDeviceCompatibility(item).laptopCompatible)
        return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.tagline.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.authorHandle.toLowerCase().includes(q) ||
        item.tags.some((t) => t.toLowerCase().includes(q))
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "newest")
        return (
          (new Date(b.createdAt).getTime() || 0) -
          (new Date(a.createdAt).getTime() || 0)
        );
      if (sortBy === "downloads") return b.installCount - a.installCount;
      if (sortBy === "stars") return b.githubStars - a.githubStars;
      if (sortBy === "alpha") return a.name.localeCompare(b.name);
      const scoreA =
        (a.isFeatured ? 1000000 : 0) + a.installCount * 2 + a.githubStars;
      const scoreB =
        (b.isFeatured ? 1000000 : 0) + b.installCount * 2 + b.githubStars;
      return scoreB - scoreA;
    });
  }, [
    listings,
    query,
    selectedType,
    selectedCategory,
    selectedAgent,
    selectedDevice,
    auditedOnly,
    sortBy,
  ]);

  const visibleItems = filtered.slice(0, visibleCount);
  const hasMore = visibleCount < filtered.length;

  return (
    <div className="space-y-7">
      {/* Semantic SEO/AEO Hero Header + Clean Play Store Search & Filter Bar */}
      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
              {selectedCategory === "all"
                ? "Security-Audited AI Skills, MCP Servers & CLI"
                : `${selectedCategory} — AI Agent Extensions`}
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              {(totalCatalogCount ?? listings.length).toLocaleString()}+ scanned extensions for Antigravity, Claude Code, Cursor, Gemini CLI, Codex &amp; Windsurf.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText("npx skilly-store scan .");
                  setCopiedQuickstart(true);
                  setTimeout(() => setCopiedQuickstart(false), 1800);
                } catch {}
              }}
              className="inline-flex w-fit shrink-0 items-center gap-2 rounded-xl border border-emerald-500/30 bg-[#0d121d] px-3 py-2 font-mono text-xs text-emerald-300 transition hover:border-emerald-400 hover:bg-emerald-500/10"
              title="Scan any local skill directory before running"
            >
              <Terminal className="h-3.5 w-3.5 shrink-0" />
              <span>npx skilly-store scan .</span>
              {copiedQuickstart ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-slate-400" />
              )}
            </button>
            <button
              type="button"
              onClick={async () => {
                try {
                  const url = `${window.location.origin}/api/mcp`;
                  await navigator.clipboard.writeText(url);
                  setCopiedRemoteMcp(true);
                  setTimeout(() => setCopiedRemoteMcp(false), 1800);
                } catch {}
              }}
              className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-xl border border-indigo-500/35 bg-indigo-500/10 px-3 py-2 text-xs font-medium text-indigo-300 transition hover:bg-indigo-500/20"
              title="Copy hosted Remote MCP URL for Claude.ai Connectors, Claude Code, Cursor & Antigravity"
            >
              {copiedRemoteMcp ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>{copiedRemoteMcp ? "Remote MCP URL Copied" : "Connect Remote MCP"}</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search skills, MCP servers, plugins & artifacts..."
              className="w-full rounded-2xl border border-slate-800 bg-[#111622] py-3 pl-11 pr-4 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by category"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="rounded-xl border border-slate-800 bg-[#111622] px-3 py-3 text-xs font-medium text-slate-200 focus:border-emerald-500 focus:outline-none sm:hidden"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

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

            <select
              aria-label="Sort extensions"
              value={sortBy}
              onChange={(e) =>
                setSortBy(
                  e.target.value as
                    | "recommended"
                    | "newest"
                    | "stars"
                    | "downloads"
                    | "alpha"
                )
              }
              className="rounded-xl border border-slate-800 bg-[#111622] px-3 py-3 text-xs font-medium text-slate-200 focus:border-emerald-500 focus:outline-none"
            >
              <option value="recommended">Recommended</option>
              <option value="newest">Newest Auto-Synced</option>
              <option value="stars">Most Starred</option>
              <option value="downloads">Most Downloaded</option>
              <option value="alpha">A – Z</option>
            </select>
          </div>
        </div>

        {/* Type & Device Compatibility Pills */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {TYPES.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => {
                  setSelectedType(t.value);
                  setSelectedCategory("all");
                }}
                className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
                  selectedType === t.value
                    ? "bg-emerald-500 font-semibold text-slate-950"
                    : "bg-[#111622] text-slate-300 ring-1 ring-slate-800 hover:bg-slate-800 hover:text-white"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div
            className="flex flex-wrap items-center gap-1.5 rounded-full border border-slate-800 bg-[#0d111a] p-1"
            role="group"
            aria-label="Filter by device compatibility"
          >
            <button
              type="button"
              onClick={() => setSelectedDevice("all")}
              className={`rounded-full px-3 py-1 text-[11px] font-medium transition ${
                selectedDevice === "all"
                  ? "bg-slate-700 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              All Devices
            </button>
            <button
              type="button"
              onClick={() => setSelectedDevice("laptop")}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-medium transition ${
                selectedDevice === "laptop"
                  ? "bg-indigo-500 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Laptop className="h-3 w-3" />
              <span>
                Laptop{detectedDevice === "laptop" ? " (Your device)" : ""}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedDevice("mobile")}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-medium transition ${
                selectedDevice === "mobile"
                  ? "bg-emerald-500 font-semibold text-slate-950"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Smartphone className="h-3 w-3" />
              <span>
                Mobile Ready{detectedDevice === "mobile" ? " (Your device)" : ""}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setAuditedOnly((prev) => !prev)}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-medium transition ${
                auditedOnly
                  ? "bg-emerald-500 font-semibold text-slate-950"
                  : "text-emerald-300 hover:bg-emerald-500/10"
              }`}
            >
              <ShieldCheck className="h-3 w-3" />
              <span>A+ / A Audited</span>
            </button>
          </div>
        </div>

        {/* Quick Category Chips */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <Layers className="h-3.5 w-3.5 shrink-0 text-slate-500" />
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
              selectedCategory === "all"
                ? "bg-indigo-500/20 text-indigo-300 ring-1 ring-indigo-500/40"
                : "bg-[#111622] text-slate-400 hover:text-slate-200"
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                selectedCategory === cat
                  ? "bg-indigo-500/20 text-indigo-300 ring-1 ring-indigo-500/40"
                  : "bg-[#111622] text-slate-400 hover:text-slate-200"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* Recommended / Featured Row */}
      {featured.length > 0 &&
        !query &&
        selectedType === "all" &&
        selectedCategory === "all" &&
        selectedAgent === "all" &&
        selectedDevice === "all" && (
          <section className="space-y-3">
            <h2 className="text-base font-semibold text-white">
              Recommended for you
            </h2>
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
                    <span className="font-medium text-emerald-300">Free</span>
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
            {selectedCategory === "all" ? "Browse Extensions" : selectedCategory}
          </h2>
          <span className="text-xs text-slate-400">
            Showing {visibleItems.length.toLocaleString()} of {filtered.length.toLocaleString()}
          </span>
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
                setSelectedCategory("all");
                setSelectedAgent("all");
                setSelectedDevice("all");
                setAuditedOnly(false);
              }}
              className="mt-3 rounded-xl bg-slate-800 px-4 py-2 text-xs font-medium text-emerald-300 hover:bg-slate-700"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {visibleItems.map((item) => (
                <ListingCard key={item.id} item={item} />
              ))}
            </div>

            {hasMore && (
              <div className="flex justify-center pt-4">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                  className="rounded-xl border border-slate-700 bg-[#111622] px-6 py-3 text-xs font-semibold text-emerald-300 transition hover:border-emerald-500/50 hover:bg-slate-800"
                >
                  Load More
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {/* Funded External Sponsors Only (hidden when $0 / unfunded) */}
      {(() => {
        const publicSlots = adSlots
          .filter(
            (s) =>
              (s.placement === "feed" || s.placement === "sidebar") &&
              s.monthlyPriceUsd > 0 &&
              s.sponsorUrl.startsWith("http")
          )
          .slice(0, 1);
        if (publicSlots.length === 0) return null;
        return (
          <section>
            <AdSlotCard slot={publicSlots[0]} />
          </section>
        );
      })()}
    </div>
  );
}
