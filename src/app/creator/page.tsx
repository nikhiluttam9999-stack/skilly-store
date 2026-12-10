"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  Coins,
  Clock,
  DollarSign,
  ExternalLink,
  Loader2,
  Lock,
  PlusCircle,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";
import {
  CreatorClaim,
  CreatorLedgerEntry,
  CreatorPayoutProfile,
  CreatorPayoutRequest,
  MonetizationConfig,
  PublicUser,
} from "@/lib/types";

interface CreatorSnapshot {
  user: PublicUser;
  config: MonetizationConfig;
  claims: CreatorClaim[];
  ledger: CreatorLedgerEntry[];
  profile: CreatorPayoutProfile | null;
  payouts: CreatorPayoutRequest[];
  totals: {
    verifiedExtensions: number;
    pendingClaims: number;
    qualifiedInstalls: number;
    sponsorViews: number;
    grossPoolUsd: number;
    creatorShareUsd: number;
    platformShareUsd: number;
    committedUsd: number;
    availableUsd: number;
  };
}

function CreatorStudioInner() {
  const searchParams = useSearchParams();
  const initialClaimSlug = searchParams.get("claim") || "";

  const [data, setData] = useState<CreatorSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [unauthorized, setUnauthorized] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [claimSlug, setClaimSlug] = useState(initialClaimSlug);
  const [claimHandle, setClaimHandle] = useState("");
  const [claimBusy, setClaimBusy] = useState(false);
  const [claimNotice, setClaimNotice] = useState<string | null>(null);
  const [claimError, setClaimError] = useState<string | null>(null);

  const [payoutMethod, setPayoutMethod] = useState<"upi" | "paypal">("upi");
  const [payoutDestination, setPayoutDestination] = useState("");
  const [payoutBusy, setPayoutBusy] = useState(false);
  const [payoutNotice, setPayoutNotice] = useState<string | null>(null);
  const [payoutError, setPayoutError] = useState<string | null>(null);

  const loadCreatorData = async () => {
    setLoading(true);
    setUnauthorized(false);
    setLoadError(null);
    try {
      const res = await fetch("/api/creator", { cache: "no-store" });
      if (res.status === 401) {
        setData(null);
        setUnauthorized(true);
        return;
      }
      if (!res.ok) {
        setLoadError("Could not load Creator Studio data. Please try again.");
        return;
      }
      const json = (await res.json()) as CreatorSnapshot;
      setData(json);
      if (json.user?.handle) {
        setClaimHandle((prev) => prev || json.user.handle);
      }
      if (json.profile) {
        setPayoutMethod(json.profile.payoutMethod);
        setPayoutDestination(json.profile.payoutDestination);
      }
    } catch {
      setLoadError("Network error loading Creator Studio.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCreatorData();
    const handler = () => loadCreatorData();
    window.addEventListener("skilly-auth-changed", handler);
    return () => window.removeEventListener("skilly-auth-changed", handler);
  }, []);

  useEffect(() => {
    if (initialClaimSlug) setClaimSlug(initialClaimSlug);
  }, [initialClaimSlug]);

  const handleClaimSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setClaimBusy(true);
    setClaimNotice(null);
    setClaimError(null);
    const normalizedHandle = claimHandle.trim().replace(/^@/, "");
    try {
      const res = await fetch("/api/creator", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "claim",
          slug: claimSlug.trim(),
          handle: normalizedHandle,
        }),
      });
      if (res.status === 401) {
        setData(null);
        setUnauthorized(true);
        return;
      }
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setClaimError(body.error || "Could not submit claim.");
        return;
      }
      setClaimNotice(
        body.claim?.status === "verified"
          ? `Verified ownership for "${body.claim.listingName}"! It is now earning ${data?.config.creatorSharePct ?? 70}% sponsor share.`
          : `Claim submitted for "${body.claim?.listingName}". Add skilly-verify:${normalizedHandle || data?.user.handle} to your repo README to verify instantly, or wait for Admin approval.`
      );
      setClaimSlug("");
      await loadCreatorData();
    } catch {
      setClaimError("Network error submitting claim.");
    } finally {
      setClaimBusy(false);
    }
  };

  const handleSavePayoutProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setPayoutBusy(true);
    setPayoutNotice(null);
    setPayoutError(null);
    try {
      const res = await fetch("/api/creator", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save-profile",
          payoutMethod,
          payoutDestination,
        }),
      });
      if (res.status === 401) {
        setData(null);
        setUnauthorized(true);
        return;
      }
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPayoutError(body.error || "Could not save payout details.");
        return;
      }
      setPayoutNotice("Payout details saved securely.");
      await loadCreatorData();
    } catch {
      setPayoutError("Network error saving payout details.");
    } finally {
      setPayoutBusy(false);
    }
  };

  const handleRequestPayout = async () => {
    setPayoutBusy(true);
    setPayoutNotice(null);
    setPayoutError(null);
    try {
      const res = await fetch("/api/creator", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "request-payout" }),
      });
      if (res.status === 401) {
        setData(null);
        setUnauthorized(true);
        return;
      }
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPayoutError(body.error || "Could not request payout.");
        return;
      }
      setPayoutNotice(
        `Payout request for $${body.payout?.amountUsd?.toFixed(2)} submitted!`
      );
      await loadCreatorData();
    } catch {
      setPayoutError("Network error requesting payout.");
    } finally {
      setPayoutBusy(false);
    }
  };

  if (loading && !data && !unauthorized) {
    return (
      <div className="py-20 text-center text-sm text-slate-400">
        Loading Creator Studio &amp; Revenue Ledger...
      </div>
    );
  }

  if (unauthorized) {
    return (
      <div className="mx-auto max-w-lg space-y-4 rounded-3xl border border-slate-800 bg-[#111622] p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-300">
          <Lock className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold text-white">
          Sign In for Creator Studio &amp; Revenue Share
        </h1>
        <p className="text-sm text-slate-400">
          Create a Creator account to publish or claim your AI skills &amp; MCPs and earn{" "}
          <strong className="text-emerald-300">70%</strong> of attributed sponsor &amp; ad
          revenue on verified installs.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            href="/login?mode=signup&next=/creator"
            className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400"
          >
            Create Creator Account
          </Link>
          <Link
            href="/login?next=/creator"
            className="rounded-xl border border-slate-700 px-5 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800"
          >
            Sign In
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
          onClick={loadCreatorData}
          className="rounded-xl bg-emerald-500 px-5 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!data) return null;

  const { user, config, claims, ledger, payouts, totals } = data;
  const displayClaimHandle =
    claimHandle.trim().replace(/^@/, "") || user.handle.replace(/^@/, "");
  const flooredAvailableUsd = Math.floor(totals.availableUsd * 100) / 100;

  return (
    <div className="space-y-8 pb-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link
            href="/"
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Store</span>
          </Link>
          <h1 className="text-2xl font-bold text-white">
            Creator Studio &amp; Revenue Share
          </h1>
          <p className="text-sm text-slate-400">
            Signed in as <span className="text-slate-200">{user.email}</span> · Verify repository ownership to earn{" "}
            <strong className="text-emerald-300">{config.creatorSharePct}%</strong> of funded Sponsor Pool revenue and unlock free Trust Badges.
          </p>
        </div>

        <Link
          href="/submit"
          className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
        >
          <PlusCircle className="h-4 w-4" />
          <span>Publish New Extension</span>
        </Link>
      </div>

      {/* KPI Strip */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/20 p-5">
          <div className="flex items-center justify-between text-xs text-emerald-300">
            <span>Available Creator Balance ({config.creatorSharePct}%)</span>
            <DollarSign className="h-4 w-4" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">
            ${totals.availableUsd.toFixed(4)}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            Min payout: ${config.minPayoutUsd.toFixed(2)} · Earned total: $
            {totals.creatorShareUsd.toFixed(4)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#111622] p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Qualified Sponsored Installs</span>
            <Sparkles className="h-4 w-4 text-indigo-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">
            {totals.qualifiedInstalls.toLocaleString()}
          </p>
          <p className="mt-1 text-[11px] text-indigo-300">
            Deduplicated 1/user/24h · Pool eCPM ${config.sponsorEcpmUsd.toFixed(2)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#111622] p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Claimed &amp; Published</span>
            <BadgeCheck className="h-4 w-4 text-sky-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">
            {totals.verifiedExtensions}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            {totals.pendingClaims} pending verification
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#111622] p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Revenue Split</span>
            <Coins className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">
            {config.creatorSharePct}% / {100 - config.creatorSharePct}%
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            Creator Share / Platform (LUPIX AI)
          </p>
        </div>
      </section>

      {/* Claim Existing Extension + Payout Setup */}
      <section className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={handleClaimSubmit}
          className="space-y-4 rounded-2xl border border-slate-800 bg-[#111622] p-6"
        >
          <h2 className="flex items-center gap-2 text-base font-semibold text-white">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <span>Claim Your Catalog Extension</span>
          </h2>
          <p className="text-xs leading-relaxed text-slate-400">
            Already listed via GitHub sync? Enter the extension slug (from its{" "}
            <code>/items/&lt;slug&gt;</code> URL) to link it to your Creator account.
            Add <code>skilly-verify:{displayClaimHandle}</code> to your repo README
            for instant approval, or submit for quick Admin review.
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Extension Slug *
              </label>
              <input
                type="text"
                required
                value={claimSlug}
                onChange={(e) => setClaimSlug(e.target.value)}
                placeholder="upstash-context7"
                className="w-full rounded-xl border border-slate-700 bg-[#090c14] px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Your GitHub Handle *
              </label>
              <input
                type="text"
                required
                value={claimHandle}
                onChange={(e) => setClaimHandle(e.target.value)}
                placeholder="your-github-handle"
                className="w-full rounded-xl border border-slate-700 bg-[#090c14] px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          {claimError && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {claimError}
            </div>
          )}
          {claimNotice && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
              {claimNotice}
            </div>
          )}

          <button
            type="submit"
            disabled={claimBusy}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-60"
          >
            {claimBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            <span>Verify &amp; Claim Extension</span>
          </button>
        </form>

        {/* Payout Setup */}
        <form
          onSubmit={handleSavePayoutProfile}
          className="space-y-4 rounded-2xl border border-slate-800 bg-[#111622] p-6"
        >
          <h2 className="flex items-center gap-2 text-base font-semibold text-white">
            <Wallet className="h-4 w-4 text-sky-400" />
            <span>Payout Setup &amp; Withdrawals</span>
          </h2>
          <p className="text-xs leading-relaxed text-slate-400">
            Configure your UPI ID (India) or PayPal email to receive{" "}
            <strong>{config.creatorSharePct}%</strong> revenue-share payouts once your
            balance reaches <strong>${config.minPayoutUsd.toFixed(2)}</strong>.
          </p>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Method
              </label>
              <select
                value={payoutMethod}
                onChange={(e) =>
                  setPayoutMethod(e.target.value === "paypal" ? "paypal" : "upi")
                }
                className="w-full rounded-xl border border-slate-700 bg-[#090c14] px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
              >
                <option value="upi">UPI (India)</option>
                <option value="paypal">PayPal (Global)</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-300">
                {payoutMethod === "upi" ? "UPI ID *" : "PayPal Email *"}
              </label>
              <input
                type="text"
                required
                value={payoutDestination}
                onChange={(e) => setPayoutDestination(e.target.value)}
                placeholder={
                  payoutMethod === "upi" ? "creator@okaxis" : "creator@domain.com"
                }
                className="w-full rounded-xl border border-slate-700 bg-[#090c14] px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          {payoutError && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {payoutError}
            </div>
          )}
          {payoutNotice && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">
              {payoutNotice}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={payoutBusy}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-700 disabled:opacity-60"
            >
              Save Payout Method
            </button>
            <button
              type="button"
              disabled={payoutBusy || totals.availableUsd < config.minPayoutUsd}
              onClick={handleRequestPayout}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Request Payout (${flooredAvailableUsd.toFixed(2)})
            </button>
          </div>
        </form>
      </section>

      {/* Extensions & Earnings Ledger */}
      <section className="rounded-2xl border border-slate-800 bg-[#111622] p-6">
        <h2 className="mb-4 text-base font-semibold text-white">
          Your Extensions &amp; Earnings Breakdown
        </h2>
        {claims.length === 0 ? (
          <p className="py-4 text-xs text-slate-400">
            No extensions claimed or published yet. Publish at{" "}
            <Link href="/submit" className="text-emerald-400 hover:underline">
              /submit
            </Link>{" "}
            or claim one above to start earning {config.creatorSharePct}% share.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="pb-2.5 font-medium">Extension</th>
                  <th className="pb-2.5 font-medium">Status</th>
                  <th className="pb-2.5 font-medium">Qualified Installs</th>
                  <th className="pb-2.5 font-medium">Gross Pool</th>
                  <th className="pb-2.5 font-medium">
                    Your {config.creatorSharePct}% Share
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {claims.map((c) => {
                  const row = ledger.find((l) => l.slug === c.slug);
                  return (
                    <tr key={c.slug}>
                      <td className="py-3">
                        <Link
                          href={`/items/${c.slug}`}
                          className="inline-flex items-center gap-1 font-medium text-white hover:text-emerald-300"
                        >
                          <span>{c.listingName}</span>
                          <ExternalLink className="h-3 w-3 text-slate-500" />
                        </Link>
                      </td>
                      <td className="py-3">
                        {c.status === "verified" ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" />
                            Verified
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-amber-300">
                            <Clock className="h-3 w-3" />
                            {c.status}
                          </span>
                        )}
                      </td>
                      <td className="py-3 text-slate-300">
                        {(row?.qualifiedInstalls || 0).toLocaleString()}
                      </td>
                      <td className="py-3 text-slate-400">
                        ${(row?.grossPoolUsd || 0).toFixed(4)}
                      </td>
                      <td className="py-3 font-semibold text-emerald-300">
                        ${(row?.creatorShareUsd || 0).toFixed(4)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Payout History */}
      {payouts.length > 0 && (
        <section className="rounded-2xl border border-slate-800 bg-[#111622] p-6">
          <h2 className="mb-4 text-base font-semibold text-white">Payout History</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="pb-2 font-medium">Date</th>
                  <th className="pb-2 font-medium">Method</th>
                  <th className="pb-2 font-medium">Destination</th>
                  <th className="pb-2 font-medium">Amount</th>
                  <th className="pb-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {payouts.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2.5 text-slate-400">
                      {new Date(p.requestedAt).toLocaleDateString()}
                    </td>
                    <td className="py-2.5 uppercase text-slate-300">{p.payoutMethod}</td>
                    <td className="py-2.5 text-slate-300">{p.payoutDestination}</td>
                    <td className="py-2.5 font-semibold text-white">
                      ${p.amountUsd.toFixed(2)}
                    </td>
                    <td className="py-2.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                          p.status === "paid"
                            ? "bg-emerald-500/15 text-emerald-300"
                            : "bg-amber-500/15 text-amber-300"
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

export default function CreatorStudioPage() {
  return (
    <Suspense
      fallback={
        <div className="py-20 text-center text-sm text-slate-400">
          Loading Creator Studio...
        </div>
      }
    >
      <CreatorStudioInner />
    </Suspense>
  );
}
