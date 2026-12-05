"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  BadgeCheck,
  Download,
  Eye,
  FileDown,
  Globe,
  Megaphone,
  MonitorSmartphone,
  RefreshCw,
  Search,
  Star,
  Trash2,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  AdSlot,
  CreatorClaim,
  CreatorLedgerEntry,
  CreatorPayoutRequest,
  Listing,
  MonetizationConfig,
  OrderRecord,
  PublicUser,
  SyncMeta,
  TrafficAnalyticsSummary,
} from "@/lib/types";

interface Snapshot {
  listings: Listing[];
  adSlots: AdSlot[];
  orders: OrderRecord[];
  traffic: TrafficAnalyticsSummary;
  syncMeta: SyncMeta;
  users: PublicUser[];
  externalUserStoreConfigured: boolean;
  monetizationConfig?: MonetizationConfig;
  creatorClaims?: CreatorClaim[];
  creatorLedger?: CreatorLedgerEntry[];
  payoutRequests?: CreatorPayoutRequest[];
  metrics: {
    totalListings: number;
    totalInstalls: number;
    grossOrdersUsd: number;
    platformFeesUsd: number;
    creatorPayoutsUsd: number;
    sponsorMonthlyUsd: number;
    estimatedAdsenseUsd: number;
  };
}

export default function DashboardPage() {
  const [data, setData] = useState<Snapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [authError, setAuthError] = useState<"unauthorized" | "forbidden" | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [sharePctInput, setSharePctInput] = useState(70);
  const [ecpmInput, setEcpmInput] = useState(4);
  const [minPayoutInput, setMinPayoutInput] = useState(10);
  const [monetizationBusy, setMonetizationBusy] = useState(false);
  const [monetizationMsg, setMonetizationMsg] = useState<string | null>(null);
  const [actionBusyKey, setActionBusyKey] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const handleManualSync = async () => {
    setSyncing(true);
    setSyncMessage(null);
    try {
      const res = await fetch("/api/admin/sync", { method: "POST" });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSyncMessage(body.error || "Sync failed.");
        return;
      }
      setSyncMessage(
        `Scanned ${body.scannedCount} latest repos — added ${body.addedCount} new verified extensions (Total: ${body.totalCount}).`
      );
      await loadSnapshot();
    } catch {
      setSyncMessage("Network error during catalog sync.");
    } finally {
      setSyncing(false);
    }
  };

  const loadSnapshot = async () => {
    setLoading(true);
    setLoadError(null);
    setAuthError(null);
    try {
      const res = await fetch("/api/dashboard", { cache: "no-store" });
      if (res.status === 401) {
        setData(null);
        setAuthError("unauthorized");
        return;
      }
      if (res.status === 403) {
        setData(null);
        setAuthError("forbidden");
        return;
      }
      if (!res.ok) {
        setLoadError("Could not load admin dashboard snapshot.");
        return;
      }
      const json = (await res.json()) as Snapshot;
      setData(json);
      if (json.monetizationConfig) {
        setSharePctInput(json.monetizationConfig.creatorSharePct);
        setEcpmInput(json.monetizationConfig.sponsorEcpmUsd);
        setMinPayoutInput(json.monetizationConfig.minPayoutUsd);
      }
    } catch {
      setLoadError("Network error loading dashboard snapshot.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSnapshot();
  }, []);

  const toggleSlotMode = async (slot: AdSlot) => {
    if (slot.placement === "install" || actionBusyKey) return;
    setActionBusyKey(`slot:${slot.id}`);
    setActionError(null);
    try {
      const nextMode = slot.mode === "adsense" ? "sponsor" : "adsense";
      const res = await fetch("/api/ads", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: slot.id, mode: nextMode }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setActionError(err.error || "Could not update ad slot.");
        return;
      }
      await loadSnapshot();
    } catch {
      setActionError("Network error updating ad slot.");
    } finally {
      setActionBusyKey(null);
    }
  };

  const handleSaveMonetizationConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (monetizationBusy) return;
    setMonetizationBusy(true);
    setMonetizationMsg(null);
    setActionError(null);
    try {
      const res = await fetch("/api/dashboard", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update-config",
          creatorSharePct: Number(sharePctInput),
          sponsorEcpmUsd: Number(ecpmInput),
          minPayoutUsd: Number(minPayoutInput),
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setActionError(body.error || "Failed to update monetization settings.");
        return;
      }
      setMonetizationMsg("Creator share & eCPM settings updated.");
      await loadSnapshot();
    } catch {
      setActionError("Network error updating monetization settings.");
    } finally {
      setMonetizationBusy(false);
    }
  };

  const handleReviewClaim = async (slug: string, decision: "verified" | "rejected") => {
    if (actionBusyKey) return;
    setActionBusyKey(`claim:${slug}`);
    setActionError(null);
    try {
      const res = await fetch("/api/dashboard", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "review-claim", slug, decision }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setActionError(body.error || "Could not update claim status.");
        return;
      }
      await loadSnapshot();
    } catch {
      setActionError("Network error reviewing claim.");
    } finally {
      setActionBusyKey(null);
    }
  };

  const handleMarkPayoutPaid = async (id: string) => {
    if (actionBusyKey) return;
    setActionBusyKey(`payout:${id}`);
    setActionError(null);
    try {
      const res = await fetch("/api/dashboard", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "mark-paid", id }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setActionError(body.error || "Could not mark payout as paid.");
        return;
      }
      await loadSnapshot();
    } catch {
      setActionError("Network error marking payout paid.");
    } finally {
      setActionBusyKey(null);
    }
  };

  const toggleListingFlag = async (
    item: Listing,
    field: "isVerified" | "isFeatured"
  ) => {
    if (actionBusyKey) return;
    setActionBusyKey(`flag:${item.id}:${field}`);
    setActionError(null);
    try {
      const res = await fetch(`/api/items/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: !item[field] }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setActionError(body.error || "Could not update listing flag.");
        return;
      }
      await loadSnapshot();
    } catch {
      setActionError("Network error updating listing flag.");
    } finally {
      setActionBusyKey(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (actionBusyKey) return;
    setActionBusyKey(`delete:${id}`);
    setActionError(null);
    try {
      const res = await fetch(`/api/items/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setActionError(body.error || "Could not delete listing.");
        return;
      }
      await loadSnapshot();
    } catch {
      setActionError("Network error deleting listing.");
    } finally {
      setActionBusyKey(null);
    }
  };

  if (loading && !data && !authError) {
    return (
      <div className="py-20 text-center text-sm text-slate-400">
        Loading Skilly Store Analytics &amp; Console...
      </div>
    );
  }

  if (authError) {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-slate-800 bg-[#111622] p-8 text-center">
        <h1 className="text-xl font-bold text-white">
          {authError === "forbidden"
            ? "Admin Access Restricted"
            : "Store Admin Sign In Required"}
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          {authError === "forbidden"
            ? "This area is restricted to the Store Admin account."
            : "Please sign in with the Store Admin email to access traffic analytics and catalog controls."}
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            href="/login?next=/dashboard"
            className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400"
          >
            Sign In
          </Link>
          <Link
            href="/"
            className="rounded-xl border border-slate-700 px-5 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-800"
          >
            Back to Store
          </Link>
        </div>
      </div>
    );
  }

  if (loadError && !data) {
    return (
      <div className="mx-auto max-w-lg space-y-4 rounded-3xl border border-rose-500/30 bg-[#111622] p-8 text-center">
        <p className="text-sm text-rose-300">{loadError}</p>
        <button
          type="button"
          onClick={loadSnapshot}
          className="rounded-xl bg-emerald-500 px-5 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!data) return null;

  const {
    metrics,
    adSlots,
    listings,
    traffic,
    syncMeta,
    users = [],
    externalUserStoreConfigured = false,
    creatorClaims = [],
    creatorLedger = [],
    payoutRequests = [],
  } = data;
  const maxDailyViews = Math.max(
    1,
    ...traffic.dailyTrend.map((d) => d.pageViews)
  );
  const totalDevices = Math.max(
    1,
    traffic.deviceBreakdown.desktop +
      traffic.deviceBreakdown.mobile +
      traffic.deviceBreakdown.tablet
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-white">
            Skilly Store Analytics &amp; Admin Console
          </h1>
          <p className="text-sm text-slate-400">
            Monitor audience traffic, search trends, install conversion, AdSense
            performance, and catalog curation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/api/analytics/export?format=csv"
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
          >
            <FileDown className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </a>
          <a
            href="/api/analytics/export?format=json"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/70 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
          >
            <FileDown className="h-3.5 w-3.5" />
            <span>Export JSON</span>
          </a>
          <button
            type="button"
            onClick={loadSnapshot}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/70 px-3.5 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {actionError && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
          {actionError}
        </div>
      )}

      {/* Auto-Update & Latest Repo Scanner */}
      <section className="rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-950/20 to-[#111622] p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <h2 className="flex items-center gap-2 text-base font-semibold text-white">
              <RefreshCw className={`h-4 w-4 text-emerald-400 ${syncing ? "animate-spin" : ""}`} />
              <span>Auto-Update &amp; Latest Repo Scanner</span>
            </h2>
            <p className="text-xs text-slate-300">
              Automatically scans GitHub &amp; curated AI registries every{" "}
              <strong>6 hours</strong> (GitHub Actions) and daily (Vercel Cron) to list
              newly published skills, plugins, MCPs &amp; artifacts.
            </p>
            <p className="text-[11px] text-slate-400">
              Last sync:{" "}
              <strong>
                {syncMeta.lastSyncedAt
                  ? new Date(syncMeta.lastSyncedAt).toLocaleString()
                  : "Initial seed"}
              </strong>{" "}
              · Added: <strong className="text-emerald-300">{syncMeta.lastSyncAdded}</strong>{" "}
              · Source: <code>{syncMeta.lastSyncSource}</code>
            </p>
          </div>

          <button
            type="button"
            disabled={syncing}
            onClick={handleManualSync}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
            <span>{syncing ? "Scanning GitHub..." : "Scan & Sync Latest Repos Now"}</span>
          </button>
        </div>

        {syncMessage && (
          <div className="mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200">
            {syncMessage}
          </div>
        )}
      </section>

      {/* Traffic & Audience KPIs */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/20 p-5">
          <div className="flex items-center justify-between text-xs text-emerald-300">
            <span>Total Page Views</span>
            <Eye className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">
            {traffic.totalPageViews.toLocaleString()}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            {traffic.uniqueVisitors.toLocaleString()} unique visitor sessions
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#111622] p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Install Conversion</span>
            <TrendingUp className="h-4 w-4 text-indigo-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">
            {traffic.conversionRatePct}%
          </p>
          <p className="mt-1 text-[11px] text-indigo-300">
            {traffic.totalDownloads} tracked installs &amp; downloads
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#111622] p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Tracked Searches</span>
            <Search className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">
            {traffic.totalSearches.toLocaleString()}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            Live audience intent queries
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#111622] p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Total Store Downloads</span>
            <Download className="h-4 w-4 text-sky-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">
            {metrics.totalInstalls.toLocaleString()}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            Across {metrics.totalListings} free extensions
          </p>
        </div>
      </section>

      {/* Daily Traffic Chart + Audience Breakdown */}
      <section className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 rounded-2xl border border-slate-800 bg-[#111622] p-6 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-semibold text-white">
              <Activity className="h-4 w-4 text-emerald-400" />
              <span>Daily Traffic &amp; Installs (Last 7 Active Days)</span>
            </h2>
          </div>

          {traffic.dailyTrend.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">
              No daily traffic recorded yet. Browse the store to generate live data.
            </p>
          ) : (
            <div className="space-y-3 pt-2">
              {traffic.dailyTrend.map((day) => {
                const barWidth = Math.max(
                  6,
                  Math.round((day.pageViews / maxDailyViews) * 100)
                );
                return (
                  <div key={day.date} className="space-y-1 text-xs">
                    <div className="flex items-center justify-between text-slate-300">
                      <span className="font-mono text-slate-400">{day.date}</span>
                      <span>
                        <strong>{day.pageViews}</strong> views ·{" "}
                        <span className="text-emerald-300">
                          {day.uniqueVisitors} visitors
                        </span>{" "}
                        ·{" "}
                        <span className="text-indigo-300">
                          {day.installs + day.downloads} installs
                        </span>
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-indigo-500"
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="space-y-5 rounded-2xl border border-slate-800 bg-[#111622] p-6">
          <div>
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
              <MonitorSmartphone className="h-4 w-4 text-sky-400" />
              <span>Devices</span>
            </h3>
            <div className="space-y-2 text-xs">
              {(["desktop", "mobile", "tablet"] as const).map((dev) => {
                const count = traffic.deviceBreakdown[dev] || 0;
                const pct = Math.round((count / totalDevices) * 100);
                return (
                  <div key={dev} className="flex items-center justify-between">
                    <span className="capitalize text-slate-300">{dev}</span>
                    <span className="text-slate-400">
                      {count} ({pct}%)
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="border-t border-slate-800 pt-4">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
              <Globe className="h-4 w-4 text-emerald-400" />
              <span>Top Referrers</span>
            </h3>
            <div className="space-y-1.5 text-xs">
              {traffic.referrerBreakdown.length === 0 ? (
                <p className="text-slate-500">No referrers yet.</p>
              ) : (
                traffic.referrerBreakdown.map((ref) => (
                  <div
                    key={ref.referrer}
                    className="flex items-center justify-between text-slate-300"
                  >
                    <span className="truncate">{ref.referrer}</span>
                    <span className="font-semibold text-white">{ref.count}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="border-t border-slate-800 pt-4">
            <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-white">
              <Search className="h-4 w-4 text-amber-400" />
              <span>Top Search Queries</span>
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {traffic.topSearches.length === 0 ? (
                <p className="text-xs text-slate-500">No search queries yet.</p>
              ) : (
                traffic.topSearches.map((sq) => (
                  <span
                    key={sq.query}
                    className="rounded-full bg-slate-800 px-2.5 py-1 text-[11px] text-slate-200"
                  >
                    {sq.query} ({sq.count})
                  </span>
                ))
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Top Extensions Funnel + Recent Live Events */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-[#111622] p-6">
          <h2 className="mb-4 flex items-center gap-2 text-base font-semibold text-white">
            <Users className="h-4 w-4 text-indigo-400" />
            <span>Extension Traffic &amp; Conversion Funnel</span>
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="pb-2 font-medium">Extension</th>
                  <th className="pb-2 font-medium">Views</th>
                  <th className="pb-2 font-medium">Installs</th>
                  <th className="pb-2 font-medium">Downloads</th>
                  <th className="pb-2 font-medium">Conv.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {traffic.topItems.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-4 text-center text-slate-500">
                      Visit an extension page to track item funnel stats.
                    </td>
                  </tr>
                ) : (
                  traffic.topItems.map((it) => (
                    <tr key={it.slug} className="text-slate-300">
                      <td className="py-2.5 font-medium text-white">{it.name}</td>
                      <td className="py-2.5">{it.views}</td>
                      <td className="py-2.5 text-emerald-300">{it.installs}</td>
                      <td className="py-2.5 text-sky-300">{it.downloads}</td>
                      <td className="py-2.5">{it.conversionPct}%</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#111622] p-6">
          <h2 className="mb-4 text-base font-semibold text-white">
            Recent Traffic Events Stream
          </h2>
          <div className="max-h-72 space-y-2 overflow-y-auto pr-1 text-xs">
            {traffic.recentEvents.map((ev) => (
              <div
                key={ev.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-800/80 bg-[#0b0f18] px-3 py-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-indigo-500/15 px-1.5 py-0.5 font-mono text-[10px] uppercase text-indigo-300">
                      {ev.eventType}
                    </span>
                    <span className="truncate font-mono text-slate-200">
                      {ev.query ? `search: "${ev.query}"` : ev.path}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[10px] text-slate-500">
                    {ev.deviceType} · {ev.browser} · ref: {ev.referrer}
                  </p>
                </div>
                <span className="shrink-0 text-[10px] text-slate-500">
                  {new Date(ev.timestamp).toLocaleTimeString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* AdSense & Direct Sponsor Slots */}
      <section className="space-y-4 rounded-2xl border border-slate-800 bg-[#111622] p-6">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-white">
              <Megaphone className="h-4 w-4 text-amber-400" />
              <span>AdSense &amp; Sponsor Monetization</span>
            </h2>
            <p className="text-xs text-slate-400">
              Set <code className="text-indigo-300">NEXT_PUBLIC_ADSENSE_CLIENT_ID</code>{" "}
              in Vercel or <code>.env.local</code> to serve live Google AdSense units
              across Skilly Store. Est. AdSense + Sponsors: $
              {(metrics.sponsorMonthlyUsd + metrics.estimatedAdsenseUsd).toFixed(2)}/mo.
            </p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {adSlots.map((slot) => {
            const ctr =
              slot.impressions > 0
                ? ((slot.clicks / slot.impressions) * 100).toFixed(2)
                : "0.00";
            return (
              <div
                key={slot.id}
                className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#0b0f18] p-4"
              >
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-semibold text-white">
                      {slot.name}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                        slot.mode === "adsense"
                          ? "bg-amber-500/15 text-amber-300"
                          : "bg-indigo-500/15 text-indigo-300"
                      }`}
                    >
                      {slot.mode}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">{slot.sponsorTitle}</p>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-center text-[11px]">
                    <div className="rounded-lg bg-slate-900 p-2">
                      <p className="text-slate-500">Views</p>
                      <p className="font-semibold text-slate-200">
                        {slot.impressions.toLocaleString()}
                      </p>
                    </div>
                    <div className="rounded-lg bg-slate-900 p-2">
                      <p className="text-slate-500">Clicks</p>
                      <p className="font-semibold text-slate-200">{slot.clicks}</p>
                    </div>
                    <div className="rounded-lg bg-slate-900 p-2">
                      <p className="text-slate-500">CTR</p>
                      <p className="font-semibold text-emerald-300">{ctr}%</p>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={slot.placement === "install"}
                  onClick={() => toggleSlotMode(slot)}
                  className="mt-4 w-full rounded-lg border border-slate-700 bg-slate-800/80 py-2 text-xs font-medium text-slate-200 hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {slot.placement === "install"
                    ? "Direct Sponsor Only (AdSense Policy Safe)"
                    : `Switch to ${slot.mode === "adsense" ? "Direct Sponsor" : "Google AdSense"}`}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Creator Revenue Share Config, Claims & Payouts */}
      <section className="space-y-6 rounded-2xl border border-slate-800 bg-[#111622] p-6">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-semibold text-white">
              Creator Revenue Share Program &amp; Payout Queue
            </h2>
            <p className="text-xs text-slate-400">
              Verified creators earn their configured % on deduplicated sponsored installs.
              Ledger pool earned so far: $
              {creatorLedger
                .reduce((s, r) => s + r.creatorShareUsd, 0)
                .toFixed(4)}{" "}
              creator / $
              {creatorLedger
                .reduce((s, r) => s + r.platformShareUsd, 0)
                .toFixed(4)}{" "}
              platform.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSaveMonetizationConfig}
          className="grid gap-3 rounded-xl border border-slate-800 bg-[#0b0f18] p-4 sm:grid-cols-4 sm:items-end"
        >
          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-400">
              Creator Share (%)
            </label>
            <input
              type="number"
              min={10}
              max={90}
              value={sharePctInput}
              onChange={(e) => {
                const v = e.target.valueAsNumber;
                if (Number.isFinite(v)) setSharePctInput(v);
              }}
              className="w-full rounded-lg border border-slate-700 bg-[#090c14] px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-400">
              Sponsor Pool eCPM ($/1K)
            </label>
            <input
              type="number"
              step="0.5"
              min={0.5}
              max={100}
              value={ecpmInput}
              onChange={(e) => {
                const v = e.target.valueAsNumber;
                if (Number.isFinite(v)) setEcpmInput(v);
              }}
              className="w-full rounded-lg border border-slate-700 bg-[#090c14] px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-400">
              Min Payout ($)
            </label>
            <input
              type="number"
              min={1}
              max={500}
              value={minPayoutInput}
              onChange={(e) => {
                const v = e.target.valueAsNumber;
                if (Number.isFinite(v)) setMinPayoutInput(v);
              }}
              className="w-full rounded-lg border border-slate-700 bg-[#090c14] px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={monetizationBusy}
            className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
          >
            {monetizationBusy ? "Saving..." : "Save Split Settings"}
          </button>
        </form>

        {monetizationMsg && (
          <p className="text-xs text-emerald-300">{monetizationMsg}</p>
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Extension Ownership Claims ({creatorClaims.length})
            </h3>
            {creatorClaims.length === 0 ? (
              <p className="text-xs text-slate-500">No creator claims yet.</p>
            ) : (
              <div className="space-y-2">
                {creatorClaims.slice(0, 10).map((c) => (
                  <div
                    key={c.slug}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#0b0f18] px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-white">{c.listingName}</p>
                      <p className="truncate text-[11px] text-slate-400">
                        @{c.ownerHandle} · {c.ownerEmail} · {c.status}
                      </p>
                    </div>
                    {c.status === "pending" && (
                      <div className="flex shrink-0 gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleReviewClaim(c.slug, "verified")}
                          className="rounded-md bg-emerald-500/20 px-2.5 py-1 font-medium text-emerald-300 hover:bg-emerald-500/30"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReviewClaim(c.slug, "rejected")}
                          className="rounded-md bg-rose-500/15 px-2.5 py-1 font-medium text-rose-300 hover:bg-rose-500/25"
                        >
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Creator Payout Requests ({payoutRequests.length})
            </h3>
            {payoutRequests.length === 0 ? (
              <p className="text-xs text-slate-500">No payout requests yet.</p>
            ) : (
              <div className="space-y-2">
                {payoutRequests.slice(0, 10).map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#0b0f18] px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-white">
                        ${p.amountUsd.toFixed(2)} → {p.payoutMethod.toUpperCase()}:{" "}
                        {p.payoutDestination}
                      </p>
                      <p className="truncate text-[11px] text-slate-400">
                        @{p.ownerHandle} ({p.ownerEmail}) · {p.status}
                      </p>
                    </div>
                    {p.status === "pending" && (
                      <button
                        type="button"
                        onClick={() => handleMarkPayoutPaid(p.id)}
                        className="shrink-0 rounded-md bg-emerald-500 px-2.5 py-1 font-semibold text-slate-950 hover:bg-emerald-400"
                      >
                        Mark Paid
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Registered Users Panel */}
      <section className="rounded-2xl border border-slate-800 bg-[#111622] p-6">
        <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-white">
              <Users className="h-4 w-4 text-emerald-400" />
              <span>Registered Users ({users.length})</span>
            </h2>
            <p className="text-xs text-slate-400">
              {externalUserStoreConfigured
                ? "Persistent cross-device Redis/KV store active."
                : "Running in serverless local/vault mode — attach a free Redis/KV store in Vercel Storage to persist all users across deploys."}
            </p>
          </div>
          <span
            className={`inline-flex shrink-0 items-center rounded-full px-3 py-1 text-[11px] font-semibold ${
              externalUserStoreConfigured
                ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30"
                : "bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30"
            }`}
          >
            {externalUserStoreConfigured ? "Persistent Store Connected" : "Ephemeral Server Cache"}
          </span>
        </div>

        {users.length === 0 ? (
          <p className="py-4 text-xs text-slate-400">
            No registered user records in this server instance yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="pb-2.5 font-medium">Name</th>
                  <th className="pb-2.5 font-medium">Email</th>
                  <th className="pb-2.5 font-medium">Role</th>
                  <th className="pb-2.5 font-medium">Sign-In Mode</th>
                  <th className="pb-2.5 font-medium">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-2.5 font-medium text-white">
                      {u.name}{" "}
                      <span className="text-slate-400">@{u.handle}</span>
                    </td>
                    <td className="py-2.5 text-slate-300">{u.email}</td>
                    <td className="py-2.5">
                      <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] uppercase text-slate-300">
                        {u.role}
                      </span>
                    </td>
                    <td className="py-2.5 text-slate-300">
                      {u.hasPassword === false ? "Email Code" : "Password + OTP"}
                    </td>
                    <td className="py-2.5 text-slate-400">
                      {u.createdAt
                        ? new Date(u.createdAt).toLocaleDateString()
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Catalog Moderation */}
      <section className="rounded-2xl border border-slate-800 bg-[#111622] p-6">
        <h2 className="mb-4 text-base font-semibold text-white">
          Catalog Curation &amp; Trust Verification
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="pb-2.5 font-medium">Listing</th>
                <th className="pb-2.5 font-medium">Type</th>
                <th className="pb-2.5 font-medium">Trust</th>
                <th className="pb-2.5 font-medium">Installs</th>
                <th className="pb-2.5 font-medium">Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {listings.map((item) => (
                <tr key={item.id}>
                  <td className="py-3">
                    <Link
                      href={`/items/${item.slug}`}
                      className="font-medium text-white hover:text-indigo-300"
                    >
                      {item.name}
                    </Link>
                  </td>
                  <td className="py-3 uppercase text-slate-400">{item.itemType}</td>
                  <td className="py-3 text-emerald-300">
                    {item.trustGrade} ({item.trustScore})
                  </td>
                  <td className="py-3 text-slate-300">
                    {item.installCount.toLocaleString()}
                  </td>
                  <td className="py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => toggleListingFlag(item, "isVerified")}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-medium ${
                          item.isVerified
                            ? "bg-sky-500/20 text-sky-300"
                            : "bg-slate-800 text-slate-400"
                        }`}
                      >
                        <BadgeCheck className="h-3.5 w-3.5" />
                        <span>{item.isVerified ? "Verified" : "Verify"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleListingFlag(item, "isFeatured")}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-medium ${
                          item.isFeatured
                            ? "bg-amber-500/20 text-amber-300"
                            : "bg-slate-800 text-slate-400"
                        }`}
                      >
                        <Star className="h-3.5 w-3.5" />
                        <span>{item.isFeatured ? "Featured" : "Feature"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-500/10 px-2.5 py-1 text-rose-300 hover:bg-rose-500/20"
                        title="Remove listing"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
