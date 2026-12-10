import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, CheckCircle2, Megaphone, ShieldCheck } from "lucide-react";
import { getPersistentAdSlots } from "@/lib/monetization";
import { SITE_URL } from "@/lib/seo";

export const revalidate = 600;

export const metadata: Metadata = {
  title: "Sponsor & DevTools Partnerships",
  description:
    "Sponsor category hubs or developer feeds on Skilly Store. Transparent sponsorship inventory powering free open-source security audits and creator rewards.",
  alternates: { canonical: `${SITE_URL}/sponsor` },
};

export default async function SponsorPage() {
  const slots = await getPersistentAdSlots();
  const fundedCount = slots.filter((s) => s.monthlyPriceUsd > 0).length;
  const polarCheckoutUrl = process.env.NEXT_PUBLIC_POLAR_SPONSOR_URL?.trim();

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <header className="rounded-3xl border border-indigo-500/30 bg-gradient-to-br from-[#12182b] via-[#0d121f] to-[#0a1414] p-6 sm:p-8">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-indigo-500/15 px-3 py-1 text-xs font-semibold text-indigo-300 ring-1 ring-indigo-500/30">
          <Megaphone className="h-3.5 w-3.5" />
          <span>DevTools Sponsorships · Zero Ad-Network Bloat</span>
        </div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">
          Reach AI Engineers Installing Skills &amp; MCP Tools
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-300">
          We keep Skilly Store free of noisy display ad networks. Instead, one clearly labeled, developer-relevant sponsor can occupy each high-intent category or feed placement—with funded sponsor revenue directly fueling open-source security audits and verified creator rewards.
        </p>

        <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-[#090c14] px-3.5 py-2 text-xs">
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          <span className="text-slate-300">
            Live Pool Status:{" "}
            <strong className={fundedCount > 0 ? "text-emerald-300" : "text-amber-300"}>
              {fundedCount > 0
                ? `${fundedCount} Funded Sponsor Slot(s) Active`
                : "Seeking Founding Category Sponsors (0 Active External Slots)"}
            </strong>
          </span>
        </div>
      </header>

      <section className="grid gap-5 md:grid-cols-2">
        <div className="flex flex-col justify-between rounded-2xl border border-emerald-500/30 bg-[#111622] p-6">
          <div>
            <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
              Founding Pilot Rate
            </span>
            <h2 className="mt-3 text-xl font-bold text-white">
              Category Takeover Sponsor
            </h2>
            <p className="mt-1 text-3xl font-bold text-white">
              $299 <span className="text-xs font-normal text-slate-400">/ month</span>
            </p>
            <ul className="mt-4 space-y-2 text-xs text-slate-300">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                Exclusive single sponsor card on one category hub (e.g., Databases &amp; SQL, Browser Automation, Security)
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                Verified first-party impression &amp; click reporting
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                70% of net sponsor pool shared with verified OSS creators in that category
              </li>
            </ul>
          </div>
          {polarCheckoutUrl ? (
            <a
              href={polarCheckoutUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex w-fit items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-emerald-400"
            >
              <span>Reserve via Polar Checkout</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          ) : (
            <a
              href="mailto:hello@lupixai.com?subject=Skilly%20Store%20Founding%20Category%20Sponsor%20(%24299%2Fmo)"
              className="mt-6 inline-flex w-fit items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-emerald-400"
            >
              <span>Book Founding Slot (hello@lupixai.com)</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          )}
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-indigo-500/30 bg-[#111622] p-6">
          <div>
            <span className="rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-300">
              Full Network Reach
            </span>
            <h2 className="mt-3 text-xl font-bold text-white">
              Global Feed &amp; Detail Sponsor
            </h2>
            <p className="mt-1 text-3xl font-bold text-white">
              $1,500 <span className="text-xs font-normal text-slate-400">/ month</span>
            </p>
            <ul className="mt-4 space-y-2 text-xs text-slate-300">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-400" />
                Primary placement across Storefront feed and 2,732+ Extension Detail pages
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-400" />
                Featured inclusion in developer guides &amp; RSS release notes
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-400" />
                Ideal for MCP hosting platforms, vector databases, sandboxes, and LLM gateways
              </li>
            </ul>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href="mailto:hello@lupixai.com?subject=Skilly%20Store%20Global%20Sponsor%20(%241500%2Fmo)"
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-400/40 bg-indigo-500/20 px-4 py-2.5 text-xs font-semibold text-indigo-200 hover:bg-indigo-500/30"
            >
              <span>Request Media Kit &amp; Availability</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
            <Link
              href="/teams"
              className="inline-flex items-center rounded-xl border border-slate-700 px-4 py-2.5 text-xs text-slate-300 hover:text-white"
            >
              Looking for B2B Team Allowlists? →
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
