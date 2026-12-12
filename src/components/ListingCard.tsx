"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BadgeCheck,
  Check,
  Copy,
  Download,
  FileCode2,
  Laptop,
  Package,
  Plug,
  Shield,
  ShieldCheck,
  Smartphone,
  Star,
  Workflow,
} from "lucide-react";
import { getDeviceCompatibility } from "@/lib/compatibility";
import { ItemType, ListingSummary } from "@/lib/types";

const TYPE_META: Record<
  ItemType,
  { label: string; badgeClass: string; Icon: typeof Package }
> = {
  skill: {
    label: "SKILL.md",
    badgeClass: "bg-indigo-500/15 text-indigo-300 ring-indigo-500/30",
    Icon: FileCode2,
  },
  plugin: {
    label: "Plugin Pack",
    badgeClass: "bg-violet-500/15 text-violet-300 ring-violet-500/30",
    Icon: Package,
  },
  mcp: {
    label: "MCP Server",
    badgeClass: "bg-cyan-500/15 text-cyan-300 ring-cyan-500/30",
    Icon: Plug,
  },
  artifact: {
    label: "Artifact",
    badgeClass: "bg-amber-500/15 text-amber-300 ring-amber-500/30",
    Icon: Workflow,
  },
};

export function ListingCard({ item }: { item: ListingSummary }) {
  const [copiedCli, setCopiedCli] = useState(false);
  const meta = TYPE_META[item.itemType];
  const TypeIcon = meta.Icon;
  const compat = getDeviceCompatibility(item);

  const trustStyle =
    item.trustGrade === "A+" || item.trustGrade === "A"
      ? {
          cls: "bg-emerald-500/10 text-emerald-300 ring-1 ring-emerald-500/25",
          label: `${item.trustGrade} Audited`,
          Icon: ShieldCheck,
        }
      : item.trustGrade === "B"
        ? {
            cls: "bg-sky-500/10 text-sky-300 ring-1 ring-sky-500/20",
            label: "B Meta-Checked",
            Icon: Shield,
          }
        : {
            cls: "bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30",
            label: `${item.trustGrade} Review`,
            Icon: AlertTriangle,
          };
  const TrustIcon = trustStyle.Icon;

  const handleCopyCli = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(`npx skilly-store install ${item.slug}`);
      setCopiedCli(true);
      setTimeout(() => setCopiedCli(false), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <Link
      href={`/items/${item.slug}`}
      prefetch={false}
      className="group flex min-w-0 flex-col justify-between rounded-2xl border border-slate-800/90 bg-[#111622] p-5 transition duration-200 hover:-translate-y-0.5 hover:border-emerald-500/50 hover:bg-[#141a29] hover:shadow-xl hover:shadow-emerald-950/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
    >
      <div className="min-w-0">
        <div className="mb-3 flex items-start justify-between gap-2.5">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-800/90 text-emerald-300 ring-1 ring-slate-700/70 group-hover:bg-emerald-500/15 group-hover:ring-emerald-500/40">
              <TypeIcon className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <h3 className="truncate text-base font-semibold text-white group-hover:text-indigo-300">
                  {item.name}
                </h3>
                {item.isVerified && (
                  <span title="Curated / Verified Publisher">
                    <BadgeCheck className="h-4 w-4 shrink-0 text-sky-400" />
                  </span>
                )}
              </div>
              <p className="truncate text-xs text-slate-400">
                by @{item.authorHandle} · {item.category}
              </p>
            </div>
          </div>

          {item.pricingModel !== "free" && (
            <span
              className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ${
                item.pricingModel === "freemium"
                  ? "bg-amber-500/10 text-amber-300 ring-amber-500/30"
                  : "bg-fuchsia-500/15 text-fuchsia-300 ring-fuchsia-500/30"
              }`}
            >
              {item.pricingModel === "freemium"
                ? `Freemium · $${item.priceUsd}`
                : `$${item.priceUsd}`}
            </span>
          )}
        </div>

        <p className="mb-4 line-clamp-2 text-sm leading-relaxed text-slate-300">
          {item.tagline}
        </p>

        <div className="mb-4 flex flex-wrap gap-1.5">
          <span
            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium ring-1 ${meta.badgeClass}`}
          >
            {meta.label}
          </span>
          <span
            title={
              compat.mobileCompatible ? compat.mobileSummary : compat.laptopSummary
            }
            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium ring-1 ${
              compat.mobileCompatible
                ? "bg-emerald-500/10 text-emerald-300 ring-emerald-500/30"
                : "bg-slate-800/90 text-slate-300 ring-slate-700/80"
            }`}
          >
            <Laptop className="h-3 w-3" />
            {compat.mobileCompatible && <Smartphone className="h-3 w-3" />}
            <span>{compat.shortBadge}</span>
          </span>
          {item.compatibleAgents.slice(0, 2).map((agent) => (
            <span
              key={agent}
              className="rounded-md bg-slate-800/80 px-2 py-0.5 text-[11px] text-slate-300 ring-1 ring-slate-700/60"
            >
              {agent}
            </span>
          ))}
          {item.compatibleAgents.length > 2 && (
            <span className="rounded-md bg-slate-800/60 px-1.5 py-0.5 text-[11px] text-slate-400">
              +{item.compatibleAgents.length - 2}
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-slate-800/80 pt-3 text-xs text-slate-400">
        <div className="flex items-center gap-2.5">
          {item.ratingCount > 0 ? (
            <span className="inline-flex items-center gap-1 tabular-nums text-amber-300">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              <span className="font-medium text-slate-200">{item.ratingAvg.toFixed(1)}</span>
              <span className="text-slate-500">({item.ratingCount})</span>
            </span>
          ) : item.githubStars > 0 ? (
            <span className="inline-flex items-center gap-1 tabular-nums text-amber-300" title="GitHub stars">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              <span className="font-medium text-slate-200">
                {item.githubStars >= 1000
                  ? `${(item.githubStars / 1000).toFixed(1)}k`
                  : item.githubStars}
              </span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-slate-300">
              <Download className="h-3.5 w-3.5 text-slate-400" />
              <span className="tabular-nums">{item.installCount.toLocaleString()}</span>
            </span>
          )}
          <button
            type="button"
            onClick={handleCopyCli}
            title={`Copy: npx skilly-store install ${item.slug}`}
            className="inline-flex items-center gap-1 rounded-md border border-slate-700/80 bg-slate-900 px-2 py-0.5 text-[11px] font-medium text-slate-300 transition hover:border-emerald-500/40 hover:text-emerald-300"
          >
            {copiedCli ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
            <span>{copiedCli ? "Copied" : "npx"}</span>
          </button>
        </div>

        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium ${trustStyle.cls}`}
          title={`Security Trust Score ${item.trustScore}/100`}
        >
          <TrustIcon className="h-3.5 w-3.5" />
          {trustStyle.label}
        </span>
      </div>
    </Link>
  );
}
