"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  Laptop,
  Loader2,
  Package,
  Plug,
  Share2,
  ShieldCheck,
  Smartphone,
  Star,
  Terminal,
  Workflow,
} from "lucide-react";
import {
  detectViewerDevice,
  getDeviceCompatibility,
  ViewerDevice,
} from "@/lib/compatibility";
import { buildVerifiedInstallCommand } from "@/lib/install-commands";
import {
  buildCursorDeeplink,
  buildVsCodeDeeplink,
  CLAUDE_CONNECTORS_SETTINGS_URL,
  extractMcpServerConfig,
} from "@/lib/mcp-deeplinks";
import {
  AdSlot,
  ItemType,
  Listing,
  ListingSummary,
  PublicUser,
  Review,
} from "@/lib/types";
import { AdSlotCard } from "./AdSlotCard";
import { ListingCard } from "./ListingCard";
import { MarkdownViewer } from "./MarkdownViewer";
import { trackClientEvent } from "./TrafficTracker";

const TYPE_ICONS: Record<ItemType, typeof Package> = {
  skill: FileCode2,
  plugin: Package,
  mcp: Plug,
  artifact: Workflow,
};

function formatDownloads(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K+`;
  return String(n);
}

export function ListingDetailClient({
  initialListing,
  initialReviews,
  suggestedListings = [],
  installSponsorSlot = null,
  detailAdSlot = null,
  verifiedCreatorHandle = null,
  creatorSharePct = 70,
}: {
  initialListing: Listing;
  initialReviews: Review[];
  suggestedListings?: ListingSummary[];
  installSponsorSlot?: AdSlot | null;
  detailAdSlot?: AdSlot | null;
  verifiedCreatorHandle?: string | null;
  creatorSharePct?: number;
}) {
  const router = useRouter();
  const [listing, setListing] = useState<Listing>(initialListing);
  const [reviews, setReviews] = useState<Review[]>(initialReviews);
  const [user, setUser] = useState<PublicUser | null>(null);
  const [authLoaded, setAuthLoaded] = useState(false);

  const [installState, setInstallState] = useState<"idle" | "installing" | "installed">(
    "idle"
  );
  const [activeAgent, setActiveAgent] = useState<string>(
    listing.compatibleAgents[0] || "Antigravity"
  );
  const [copied, setCopied] = useState(false);
  const [copiedBadge, setCopiedBadge] = useState(false);
  const [copiedMcpUrl, setCopiedMcpUrl] = useState(false);
  const [copiedShareUrl, setCopiedShareUrl] = useState(false);
  const [copiedMobilePrompt, setCopiedMobilePrompt] = useState(false);
  const [viewerDevice, setViewerDevice] = useState<ViewerDevice>("laptop");
  const [showDocs, setShowDocs] = useState(true);

  const [reviewerName, setReviewerName] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [installError, setInstallError] = useState<string | null>(null);
  const prevSlugRef = useRef<string>(initialListing.slug);

  // Sync listing & reviews on prop updates, and reset per-item UI state when slug changes
  useEffect(() => {
    setListing(initialListing);
    setReviews(initialReviews);
    if (prevSlugRef.current !== initialListing.slug) {
      prevSlugRef.current = initialListing.slug;
      setInstallState("idle");
      setInstallError(null);
      setActiveAgent(initialListing.compatibleAgents[0] || "Antigravity");
      setCopied(false);
      setCopiedBadge(false);
      setCopiedShareUrl(false);
      setCopiedMobilePrompt(false);
      setShowDocs(true);
      setReviewComment("");
      setReviewError(null);
    }
  }, [initialListing, initialReviews]);

  useEffect(() => {
    const loadMe = () => {
      fetch("/api/auth/me", { cache: "no-store" })
        .then((r) => r.json())
        .then((d) => {
          setUser(d.user || null);
          if (d.user?.name) {
            setReviewerName((prev) => prev || d.user.name);
          }
        })
        .catch(() => {})
        .finally(() => setAuthLoaded(true));
    };
    loadMe();
    setViewerDevice(detectViewerDevice());
    window.addEventListener("skilly-auth-changed", loadMe);
    return () => window.removeEventListener("skilly-auth-changed", loadMe);
  }, []);

  const IconComponent = TYPE_ICONS[listing.itemType] || FileCode2;
  const compat = getDeviceCompatibility(listing);

  // Verified local install command derived from listing & upstream GitHub source
  const installCommand = buildVerifiedInstallCommand({
    agent: activeAgent,
    slug: listing.slug,
    itemType: listing.itemType,
    githubUrl: listing.githubUrl,
    existingCommands: listing.installCommands,
  });

  const handleInstallClick = async () => {
    setInstallError(null);
    setInstallState("installing");
    try {
      const res = await fetch(`/api/items/${listing.slug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "install" }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setInstallState("idle");
        setInstallError(err.error || "Could not record install. Command below is ready to use.");
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (data.listing) setListing(data.listing);
      setInstallState("installed");
      trackClientEvent({
        eventType: "install",
        path: `/items/${listing.slug}`,
        slug: listing.slug,
      });
    } catch {
      setInstallState("idle");
      setInstallError("Network error while recording install; you can still copy the command below.");
    }
  };

  const siteOrigin = (
    typeof window !== "undefined" ? window.location.origin : process.env.NEXT_PUBLIC_SITE_URL || "https://skilly-store.vercel.app"
  ).replace(/\/+$/, "");
  const badgeMarkdown = `[![Skilly Store](${siteOrigin}/api/badge/${listing.slug})](${siteOrigin}/items/${listing.slug})`;
  const handleCopyBadge = async () => {
    try {
      await navigator.clipboard.writeText(badgeMarkdown);
      setCopiedBadge(true);
      setTimeout(() => setCopiedBadge(false), 1800);
    } catch {
      // Ignore clipboard errors
    }
  };

  const handleCopyCommand = async () => {
    try {
      await navigator.clipboard.writeText(installCommand);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard permission errors in restricted contexts
    }
  };

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedShareUrl(true);
      setTimeout(() => setCopiedShareUrl(false), 1800);
    } catch {
      // Ignore clipboard permission errors in restricted contexts
    }
  };

  const handleCopyMobilePrompt = async () => {
    try {
      const snippet = [
        `# ${listing.name}`,
        listing.tagline,
        "",
        listing.description,
        "",
        listing.readmeMarkdown ? listing.readmeMarkdown.slice(0, 3500) : "",
      ]
        .filter(Boolean)
        .join("\n");
      await navigator.clipboard.writeText(snippet);
      setCopiedMobilePrompt(true);
      setTimeout(() => setCopiedMobilePrompt(false), 1800);
    } catch {
      // Ignore clipboard permission errors in restricted contexts
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewComment.trim()) return;
    setReviewBusy(true);
    setReviewError(null);
    try {
      const res = await fetch(`/api/items/${listing.slug}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          authorName: reviewerName || "Developer",
          rating: reviewRating,
          comment: reviewComment,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setReviewError(data.error || "Could not submit review.");
        return;
      }
      setReviews((prev) => [data.review, ...prev]);
      setListing(data.listing);
      setReviewerName("");
      setReviewComment("");
    } catch {
      setReviewError("Network error submitting review.");
    } finally {
      setReviewBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back to Store</span>
      </Link>

      {/* Play Store App Header */}
      <section className="rounded-3xl border border-slate-800 bg-[#111622] p-6 sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4 sm:gap-5">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500/20 to-indigo-500/20 text-emerald-300 ring-1 ring-emerald-500/30 sm:h-20 sm:w-20">
              <IconComponent className="h-8 w-8 sm:h-10 sm:w-10" />
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold text-white sm:text-3xl">
                  {listing.name}
                </h1>
                {listing.isVerified && (
                  <BadgeCheck className="h-5 w-5 text-sky-400" />
                )}
              </div>

              <p className="text-sm font-medium text-emerald-400">
                {listing.authorName} · {listing.category}
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px]">
                {verifiedCreatorHandle ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-medium text-emerald-300">
                    <BadgeCheck className="h-3 w-3" />
                    Verified Maintainer (@{verifiedCreatorHandle})
                  </span>
                ) : (
                  <Link
                    href={`/creator?claim=${encodeURIComponent(listing.slug)}`}
                    className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-900/70 px-2.5 py-0.5 text-slate-300 transition hover:border-emerald-500/40 hover:text-emerald-300"
                  >
                    Maintain this repo? Verify &amp; run deep scan →
                  </Link>
                )}
              </div>

              <p className="max-w-xl text-xs leading-relaxed text-slate-300 sm:text-sm">
                {listing.tagline}
              </p>
            </div>
          </div>
        </div>

        {/* Play Store Stats Strip */}
        <div className="mt-6 grid grid-cols-2 gap-4 border-y border-slate-800/80 py-4 sm:grid-cols-4">
          <div>
            <div className="flex items-center gap-1 text-sm font-bold text-white">
              <span>{listing.ratingAvg.toFixed(1)}</span>
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            </div>
            <p className="text-[11px] text-slate-400">
              {listing.ratingCount} reviews
            </p>
          </div>

          <div>
            <p className="text-sm font-bold text-white">
              {formatDownloads(listing.installCount)}
            </p>
            <p className="text-[11px] text-slate-400">Downloads</p>
          </div>

          <div>
            <div
              className={`flex items-center gap-1 text-sm font-bold ${
                listing.trustGrade === "A+" || listing.trustGrade === "A"
                  ? "text-emerald-300"
                  : listing.trustGrade === "B"
                    ? "text-sky-300"
                    : "text-amber-300"
              }`}
            >
              <ShieldCheck className="h-4 w-4" />
              <span>Grade {listing.trustGrade}</span>
            </div>
            <p className="text-[11px] text-slate-400">
              {listing.trustGrade === "A+" || listing.trustGrade === "A"
                ? "Deep Audited"
                : listing.trustGrade === "B"
                  ? "Metadata Checked"
                  : "Review Flags"}
            </p>
          </div>

          <div>
            <p className="text-sm font-bold text-white">
              {listing.pricingModel === "free"
                ? "Free"
                : listing.pricingModel === "freemium"
                  ? `Free · Pro $${listing.priceUsd}`
                  : `$${listing.priceUsd}`}
            </p>
            <p className="text-[11px] text-slate-400">{listing.license}</p>
          </div>
        </div>

        {/* Device-Aware Compatibility Banner */}
        <div
          className={`mt-5 rounded-2xl border p-4 ${
            viewerDevice === "mobile" && !compat.mobileCompatible
              ? "border-amber-500/30 bg-amber-500/10"
              : "border-emerald-500/25 bg-[#0c141c]"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold">
              {viewerDevice === "mobile" ? (
                compat.mobileCompatible ? (
                  <>
                    <Smartphone className="h-4 w-4 text-emerald-400" />
                    <span className="text-emerald-300">
                      Compatible with your Mobile · {compat.runtimeLabel}
                    </span>
                  </>
                ) : (
                  <>
                    <Laptop className="h-4 w-4 text-amber-300" />
                    <span className="text-amber-200">
                      Laptop / Desktop Required · {compat.runtimeLabel}
                    </span>
                  </>
                )
              ) : (
                <>
                  <Laptop className="h-4 w-4 text-emerald-400" />
                  <span className="text-emerald-300">
                    Compatible with your Laptop · {compat.shortBadge} (
                    {compat.runtimeLabel})
                  </span>
                </>
              )}
            </div>

            <div
              className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#090d14] p-0.5 text-[11px]"
              role="group"
              aria-label="Preview device compatibility"
            >
              <button
                type="button"
                onClick={() => setViewerDevice("laptop")}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium transition ${
                  viewerDevice === "laptop"
                    ? "bg-slate-700 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Laptop className="h-3 w-3" />
                <span>Laptop</span>
              </button>
              <button
                type="button"
                onClick={() => setViewerDevice("mobile")}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium transition ${
                  viewerDevice === "mobile"
                    ? "bg-slate-700 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Smartphone className="h-3 w-3" />
                <span>Mobile</span>
              </button>
            </div>
          </div>

          <p className="mt-2 text-xs leading-relaxed text-slate-300">
            {viewerDevice === "mobile" ? compat.mobileSummary : compat.laptopSummary}
          </p>

          {viewerDevice === "mobile" && !compat.mobileCompatible && (
            <div className="mt-3">
              <button
                type="button"
                onClick={handleCopyShareLink}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-200 transition hover:bg-amber-500/20"
              >
                {copiedShareUrl ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Share2 className="h-3.5 w-3.5" />
                )}
                <span>
                  {copiedShareUrl
                    ? "Link Copied for Laptop"
                    : "Copy Link to Open on Laptop"}
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Zero-Friction Install CTA + Always-Visible Terminal & Chat Panel */}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleInstallClick}
            disabled={installState === "installing"}
            className="inline-flex min-w-[200px] items-center justify-center gap-2 rounded-xl bg-emerald-500 px-6 py-3 text-sm font-bold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-70"
          >
            {installState === "installing" ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Recording install...</span>
              </>
            ) : installState === "installed" ? (
              <>
                <CheckCircle2 className="h-4 w-4" />
                <span>Installed &amp; Verified</span>
              </>
            ) : (
              <>
                <Download className="h-4 w-4" />
                <span>Install (Free · No Login)</span>
              </>
            )}
          </button>
          <a
            href={`/api/items/${listing.slug}/download`}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-3 text-xs font-semibold text-slate-200 transition hover:border-emerald-500/40 hover:text-white"
          >
            <Download className="h-4 w-4 text-emerald-400" />
            <span>Download Package File</span>
          </a>
          {installError && (
            <p className="w-full text-xs text-rose-300">{installError}</p>
          )}
        </div>

        {/* Always-Visible On-Platform Install & Setup Panel */}
        <div className="mt-6 space-y-3 rounded-2xl border border-emerald-500/30 bg-[#0b1218] p-5">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
                <Terminal className="h-4 w-4" />
                <span>Run in your local terminal — pick your AI tool</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {listing.compatibleAgents.map((agent) => (
                  <button
                    key={agent}
                    type="button"
                    onClick={() => setActiveAgent(agent)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                      activeAgent === agent
                        ? "bg-emerald-500 text-slate-950 font-semibold"
                        : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                    }`}
                  >
                    {agent}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#070a0f] px-4 py-3">
              <code className="overflow-x-auto whitespace-nowrap font-mono text-xs text-emerald-300">
                {installCommand}
              </code>
              <button
                type="button"
                onClick={handleCopyCommand}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? "Copied" : "Copy"}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
              <span>
                Skilly CLI (SHA-verified pre-scan):{" "}
                <code className="text-emerald-300">
                  npx skilly-store install {listing.slug} --agent {activeAgent.toLowerCase().replace(/\s+/g, "-")}
                </code>
              </span>
              <button
                type="button"
                onClick={handleCopyBadge}
                className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] font-medium text-sky-300 hover:border-sky-500/40 hover:text-sky-200"
              >
                {copiedBadge ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                <span>{copiedBadge ? "README Badge Copied" : "Copy README Badge"}</span>
              </button>
            </div>

            {listing.githubUrl && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                <span>
                  Verified upstream source:{" "}
                  <a
                    href={listing.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-sky-300 hover:text-sky-200"
                  >
                    <span>{listing.githubUrl.replace(/^https?:\/\/(www\.)?github\.com\//i, "")}</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </span>
                <span>Run terminal commands on your local machine, not inside web chat UIs.</span>
              </div>
            )}

            {listing.itemType === "mcp" && (() => {
              const extracted = extractMcpServerConfig({
                slug: listing.slug,
                siteOrigin,
                installCommands: listing.installCommands,
                readmeMarkdown: listing.readmeMarkdown,
              });
              const cursorHref = buildCursorDeeplink(extracted.name, extracted.config);
              const vscodeHref = buildVsCodeDeeplink(extracted.name, extracted.config);
              return (
                <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
                  <a
                    href={cursorHref}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-3 py-1.5 font-semibold text-emerald-300 ring-1 ring-emerald-500/30 transition hover:bg-emerald-500/25"
                  >
                    <span>Install in Cursor</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  <a
                    href={vscodeHref}
                    className="inline-flex items-center gap-1 rounded-lg bg-sky-500/15 px-3 py-1.5 font-semibold text-sky-300 ring-1 ring-sky-500/30 transition hover:bg-sky-500/25"
                  >
                    <span>Install in VS Code</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  <a
                    href={CLAUDE_CONNECTORS_SETTINGS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg bg-indigo-500/15 px-3 py-1.5 font-semibold text-indigo-300 ring-1 ring-indigo-500/30 transition hover:bg-indigo-500/25"
                  >
                    <span>Open Claude Connectors</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              );
            })()}

            {/\bYOUR_[A-Z0-9_]+\b|PERSONAL_ACCESS_TOKEN|API_KEY/i.test(installCommand) && (
              <div className="rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
                Requires your own scoped API key / Personal Access Token (replace placeholder tokens before running in your terminal).
              </div>
            )}

            <div className="rounded-xl border border-slate-800/80 bg-[#0d131d] px-3.5 py-2.5 text-xs text-slate-300">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="font-semibold text-white">Using Claude.ai Web / Mobile Chat?</span>{" "}
                  <span className="text-slate-400">
                    {listing.itemType === "mcp"
                      ? "Chat cannot execute terminal commands (`claude mcp add...` / `npx...`). Add remote HTTP URLs in Settings → Connectors, or run terminal commands on your laptop."
                      : "Web chats cannot install packages onto your computer—download the skill file to upload, or copy the prompt."}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(`${siteOrigin}/api/mcp`);
                        setCopiedMcpUrl(true);
                        setTimeout(() => setCopiedMcpUrl(false), 1800);
                      } catch {}
                    }}
                    className="inline-flex items-center gap-1.5 font-medium text-indigo-300 hover:text-indigo-200"
                    title="Paste into Claude.ai Settings -> Connectors -> Add custom connector"
                  >
                    {copiedMcpUrl ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedMcpUrl ? "Skilly MCP URL Copied" : "Copy Skilly MCP URL"}</span>
                  </button>
                  {compat.mobileCompatible &&
                    (listing.itemType === "skill" ||
                      listing.itemType === "artifact") && (
                      <button
                        type="button"
                        onClick={handleCopyMobilePrompt}
                        className="inline-flex items-center gap-1.5 font-medium text-sky-300 hover:text-sky-200"
                      >
                        {copiedMobilePrompt ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <Smartphone className="h-3.5 w-3.5" />
                        )}
                        <span>
                          {copiedMobilePrompt
                            ? "Chat Prompt Copied"
                            : "Copy Prompt for Chat"}
                        </span>
                      </button>
                    )}
                  <a
                    href={`/api/items/${listing.slug}/download?track=0`}
                    className="inline-flex items-center gap-1.5 font-medium text-emerald-400 hover:text-emerald-300"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Save package file</span>
                  </a>
                </div>
              </div>
            </div>
        </div>
      </section>

      {/* Suggested Similar Extensions by Category (Right After Install) */}
      {suggestedListings.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white">
              Suggested in {listing.category}
            </h2>
            <Link
              href={`/category/${listing.category.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")}`}
              className="text-xs font-medium text-emerald-400 hover:text-emerald-300"
            >
              See all
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {suggestedListings.map((item) => (
              <ListingCard key={item.id} item={item} />
            ))}
          </div>
        </section>
      )}

      {/* About this extension */}
      <section className="space-y-4 rounded-2xl border border-slate-800 bg-[#111622] p-6">
        <h2 className="text-lg font-semibold text-white">About this extension</h2>
        <p className="text-sm leading-relaxed text-slate-300">
          {listing.description}
        </p>

        <div className="flex flex-wrap gap-2 pt-1">
          {listing.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-slate-800/90 px-3 py-1 text-xs text-slate-300"
            >
              #{tag}
            </span>
          ))}
        </div>
      </section>

      {/* Downloads, Compatibility & Details Grid */}
      <section className="space-y-4 rounded-2xl border border-slate-800 bg-[#111622] p-6">
        <h2 className="text-lg font-semibold text-white">
          Downloads &amp; Compatibility
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-800 bg-[#0b0f18] p-4">
            <p className="text-xs text-slate-400">Total Downloads</p>
            <p className="mt-1 text-lg font-bold text-white">
              {listing.installCount.toLocaleString()}
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#0b0f18] p-4">
            <p className="text-xs text-slate-400">Package Format</p>
            <p className="mt-1 text-lg font-bold uppercase text-indigo-300">
              {listing.itemType}
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#0b0f18] p-4">
            <p className="text-xs text-slate-400">License</p>
            <p className="mt-1 text-lg font-bold text-white">{listing.license}</p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-[#0b0f18] p-4">
            <p className="text-xs text-slate-400">Updated</p>
            <p className="mt-1 text-lg font-bold text-white">
              {new Date(listing.updatedAt).toLocaleDateString()}
            </p>
          </div>
        </div>

        <div className="pt-2">
          <p className="mb-2 text-xs font-medium text-slate-400">
            Device &amp; Platform Compatibility
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-[#0b0f18] p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                  <Laptop className="h-4 w-4 text-emerald-400" />
                  Laptop &amp; Desktop
                </span>
                <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                  Supported
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                {compat.laptopSummary}
              </p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-[#0b0f18] p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                  <Smartphone
                    className={`h-4 w-4 ${
                      compat.mobileCompatible ? "text-emerald-400" : "text-amber-300"
                    }`}
                  />
                  Mobile (iOS &amp; Android)
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    compat.mobileCompatible
                      ? "bg-emerald-500/15 text-emerald-300"
                      : "bg-amber-500/15 text-amber-300"
                  }`}
                >
                  {compat.mobileCompatible ? "Mobile Ready" : "Laptop Only"}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                {compat.mobileSummary}
              </p>
            </div>
          </div>
        </div>

        <div className="pt-2">
          <p className="mb-2 text-xs font-medium text-slate-400">
            Supported AI Assistants
          </p>
          <div className="flex flex-wrap gap-2">
            {listing.compatibleAgents.map((agent) => (
              <span
                key={agent}
                className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200"
              >
                {agent}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Policy-Safe Detail Display Ad Slot (generous spacing below compatibility) */}
      {detailAdSlot && <AdSlotCard slot={detailAdSlot} />}

      {/* Data Safety & Verification */}
      <section className="space-y-4 rounded-2xl border border-slate-800 bg-[#111622] p-6">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-white">
            <ShieldCheck className="h-5 w-5 text-emerald-400" />
            <span>Safety &amp; Security Check</span>
          </h2>
          <span className="rounded-lg bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-300">
            Trust Score {listing.trustScore}/100 ({listing.trustGrade})
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {listing.securityFlags.map((flag, idx) => (
            <div
              key={idx}
              className={`rounded-xl border p-3.5 text-xs ${
                flag.severity === "high"
                  ? "border-rose-500/30 bg-rose-500/10 text-rose-200"
                  : flag.severity === "warn"
                    ? "border-amber-500/30 bg-amber-500/10 text-amber-200"
                    : "border-slate-800 bg-[#0b0f18] text-slate-300"
              }`}
            >
              <div className="mb-1 flex items-center gap-1.5 font-semibold">
                {flag.severity !== "info" && (
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                )}
                <span>{flag.rule}</span>
              </div>
              <p className="text-[11px] leading-relaxed opacity-90">
                {flag.detail}
              </p>
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between border-t border-slate-800/70 pt-3 text-[11px] text-slate-400">
          <span>Are you the repository maintainer or found a security issue?</span>
          <Link
            href={`/terms?slug=${encodeURIComponent(listing.slug)}#takedown`}
            className="font-medium text-rose-300 hover:text-rose-200"
          >
            Request Takedown / Opt-Out →
          </Link>
        </div>
      </section>

      {/* Documentation & Features Guide (Minimized / Collapsible) */}
      <section className="rounded-2xl border border-slate-800 bg-[#111622] p-5">
        <button
          type="button"
          onClick={() => setShowDocs((prev) => !prev)}
          className="flex w-full items-center justify-between text-left"
        >
          <span className="text-sm font-semibold text-white">
            Features &amp; Documentation
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400">
            <span>{showDocs ? "Hide" : "Show"}</span>
            {showDocs ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </span>
        </button>

        {showDocs && (
          <div className="mt-4 border-t border-slate-800 pt-4">
            <MarkdownViewer content={listing.readmeMarkdown} />
          </div>
        )}
      </section>

      {/* Ratings & Reviews */}
      <section className="space-y-5 rounded-2xl border border-slate-800 bg-[#111622] p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">
            Ratings &amp; Reviews ({reviews.length})
          </h2>
          <div className="flex items-center gap-1.5 text-sm font-semibold text-amber-300">
            <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
            <span>{listing.ratingAvg.toFixed(1)}</span>
          </div>
        </div>

        {authLoaded && !user ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#0b0f18] p-4 text-xs text-slate-300">
            <span>Sign in to post a verified developer review.</span>
            <Link
              href={`/login?next=${encodeURIComponent(`/items/${listing.slug}`)}`}
              className="rounded-lg bg-slate-800 px-3 py-1.5 font-semibold text-emerald-300 hover:bg-slate-700"
            >
              Sign In to Review
            </Link>
          </div>
        ) : (
        <form
          onSubmit={handleReviewSubmit}
          className="space-y-3 rounded-xl border border-slate-800 bg-[#0b0f18] p-4"
        >
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={reviewerName}
              onChange={(e) => setReviewerName(e.target.value)}
              placeholder="Your name"
              className="flex-1 rounded-lg border border-slate-700 bg-[#090c14] px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
            />
            <select
              aria-label="Rating"
              value={reviewRating}
              onChange={(e) => setReviewRating(Number(e.target.value))}
              className="rounded-lg border border-slate-700 bg-[#090c14] px-3 py-2 text-xs text-amber-300 focus:border-emerald-500 focus:outline-none"
            >
              <option value={5}>★★★★★ (5/5)</option>
              <option value={4}>★★★★☆ (4/5)</option>
              <option value={3}>★★★☆☆ (3/5)</option>
              <option value={2}>★★☆☆☆ (2/5)</option>
              <option value={1}>★☆☆☆☆ (1/5)</option>
            </select>
          </div>
          <textarea
            rows={2}
            required
            value={reviewComment}
            onChange={(e) => setReviewComment(e.target.value)}
            placeholder="Write a review..."
            className="w-full rounded-lg border border-slate-700 bg-[#090c14] px-3 py-2 text-xs text-white focus:border-emerald-500 focus:outline-none"
          />
          {reviewError && (
            <p className="text-xs text-rose-300">{reviewError}</p>
          )}
          <button
            type="submit"
            disabled={reviewBusy}
            className="rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
          >
            {reviewBusy ? "Posting..." : "Submit Review"}
          </button>
        </form>
        )}

        <div className="space-y-3">
          {reviews.length === 0 ? (
            <p className="text-xs text-slate-400">
              No reviews yet. Be the first to review!
            </p>
          ) : (
            reviews.map((rev) => (
              <div
                key={rev.id}
                className="rounded-xl border border-slate-800/80 bg-[#0b0f18] p-4"
              >
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-xs font-semibold text-white">
                    {rev.authorName}
                  </span>
                  <span className="text-xs text-amber-400">
                    {"★".repeat(rev.rating)}
                    <span className="text-slate-600">
                      {"★".repeat(5 - rev.rating)}
                    </span>
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-slate-300">
                  {rev.comment}
                </p>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
