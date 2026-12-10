"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  GitBranch,
  Loader2,
  Lock,
  Rocket,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { AgentTarget, ItemType, PublicUser, SecurityFlag } from "@/lib/types";

const ALL_AGENTS: AgentTarget[] = [
  "Antigravity",
  "Claude Code",
  "Cursor",
  "Gemini CLI",
  "Codex",
  "Windsurf",
];

const CATEGORIES = [
  "AI & Agents",
  "Engineering & DevOps",
  "Browser & Web Automation",
  "Databases & SQL",
  "Search & Research",
  "Data & Analytics",
  "Design, Video & 3D",
  "Security & Compliance",
  "Communication & Productivity",
  "Coding Rules & Artifacts",
  "Workflows & Automation",
  "Marketing & Growth",
];

export default function SubmitPage() {
  const router = useRouter();
  const [user, setUser] = useState<PublicUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [githubInput, setGithubInput] = useState("");
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [detectedFiles, setDetectedFiles] = useState<string[]>([]);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [tagline, setTagline] = useState("");
  const [description, setDescription] = useState("");
  const [itemType, setItemType] = useState<ItemType>("skill");
  const [category, setCategory] = useState("Engineering & DevOps");
  const [authorHandle, setAuthorHandle] = useState("");
  const [githubStars, setGithubStars] = useState(0);
  const [license, setLicense] = useState("MIT");
  const [tags, setTags] = useState("skill, ai, automation");
  const [compatibleAgents, setCompatibleAgents] = useState<AgentTarget[]>([
    "Antigravity",
    "Claude Code",
    "Cursor",
  ]);
  const [readmeMarkdown, setReadmeMarkdown] = useState("");
  const [trustScore, setTrustScore] = useState<number | null>(null);
  const [trustGrade, setTrustGrade] = useState<"A+" | "A" | "B" | "C" | null>(null);
  const [securityFlags, setSecurityFlags] = useState<SecurityFlag[]>([]);
  const [installCommands, setInstallCommands] = useState<Record<string, string>>({});

  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [authRequiredError, setAuthRequiredError] = useState(false);

  const DRAFT_STORAGE_KEY = "skilly_submit_draft_v1";

  const saveDraft = () => {
    try {
      sessionStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify({
          githubInput,
          detectedFiles,
          name,
          slug,
          tagline,
          description,
          itemType,
          category,
          authorHandle,
          githubStars,
          license,
          tags,
          compatibleAgents,
          readmeMarkdown,
          trustScore,
          trustGrade,
          securityFlags,
          installCommands,
        })
      );
    } catch {
      // Ignore storage quota or private browsing errors
    }
  };

  const clearDraft = () => {
    try {
      sessionStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(DRAFT_STORAGE_KEY);
      if (raw) {
        const draft = JSON.parse(raw);
        if (draft && typeof draft === "object") {
          if (typeof draft.githubInput === "string") setGithubInput(draft.githubInput);
          if (Array.isArray(draft.detectedFiles)) setDetectedFiles(draft.detectedFiles);
          if (typeof draft.name === "string") setName(draft.name);
          if (typeof draft.slug === "string") setSlug(draft.slug);
          if (typeof draft.tagline === "string") setTagline(draft.tagline);
          if (typeof draft.description === "string") setDescription(draft.description);
          if (typeof draft.itemType === "string") setItemType(draft.itemType as ItemType);
          if (typeof draft.category === "string") setCategory(draft.category);
          if (typeof draft.authorHandle === "string") setAuthorHandle(draft.authorHandle);
          if (typeof draft.githubStars === "number") setGithubStars(draft.githubStars);
          if (typeof draft.license === "string") setLicense(draft.license);
          if (typeof draft.tags === "string") setTags(draft.tags);
          if (Array.isArray(draft.compatibleAgents)) setCompatibleAgents(draft.compatibleAgents);
          if (typeof draft.readmeMarkdown === "string") setReadmeMarkdown(draft.readmeMarkdown);
          if (typeof draft.trustScore === "number") setTrustScore(draft.trustScore);
          if (typeof draft.trustGrade === "string") setTrustGrade(draft.trustGrade);
          if (Array.isArray(draft.securityFlags)) setSecurityFlags(draft.securityFlags);
          if (draft.installCommands && typeof draft.installCommands === "object") {
            setInstallCommands(draft.installCommands);
          }
        }
      }
    } catch {
      // Ignore malformed draft
    }

    const loadAuth = () => {
      fetch("/api/auth/me", { cache: "no-store" })
        .then((r) => r.json())
        .then((d) => {
          setUser(d.user || null);
          if (d.user) {
            setAuthRequiredError(false);
          }
          if (d.user?.handle) {
            setAuthorHandle((prev) => prev || d.user.handle);
          }
        })
        .catch(() => {})
        .finally(() => setAuthChecked(true));
    };

    loadAuth();
    window.addEventListener("skilly-auth-changed", loadAuth);
    return () => window.removeEventListener("skilly-auth-changed", loadAuth);
  }, []);

  const handleImport = async (urlOverride?: string) => {
    const targetUrl = urlOverride ?? githubInput;
    if (!targetUrl.trim()) return;
    if (urlOverride) setGithubInput(urlOverride);

    setImporting(true);
    setImportError(null);
    setPublishError(null);

    try {
      const res = await fetch("/api/github/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: targetUrl }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setImportError(data.error || "Could not fetch repository");
        return;
      }

      const p = data.preview;
      if (p.githubUrl) setGithubInput(p.githubUrl);
      setName(p.name);
      setSlug(p.slug);
      setTagline(p.tagline);
      setDescription(p.description);
      setItemType(p.itemType);
      setCategory(p.category);
      setAuthorHandle(p.authorHandle);
      setGithubStars(p.githubStars);
      setLicense(p.license);
      setTags(p.tags.join(", "));
      setCompatibleAgents(p.compatibleAgents);
      setReadmeMarkdown(p.readmeMarkdown);
      setTrustScore(p.trustScore);
      setTrustGrade(p.trustGrade);
      setSecurityFlags(p.securityFlags);
      setInstallCommands(p.installCommands);
      setDetectedFiles(p.detectedFiles || []);
    } catch {
      setImportError("Network error contacting GitHub importer.");
    } finally {
      setImporting(false);
    }
  };

  const toggleAgent = (agent: AgentTarget) => {
    setCompatibleAgents((prev) =>
      prev.includes(agent) ? prev.filter((a) => a !== agent) : [...prev, agent]
    );
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setPublishing(true);
    setPublishError(null);
    setAuthRequiredError(false);

    try {
      const res = await fetch("/api/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          slug,
          tagline,
          description,
          itemType,
          category,
          authorHandle: authorHandle || "creator",
          authorName: authorHandle || "Creator",
          githubUrl: githubInput.trim() || "https://github.com/example/extension",
          githubStars,
          license,
          pricingModel: "free",
          priceUsd: 0,
          tags: tags
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean),
          compatibleAgents,
          readmeMarkdown,
          trustScore: trustScore ?? undefined,
          trustGrade: trustGrade ?? undefined,
          securityFlags: securityFlags.length > 0 ? securityFlags : undefined,
          installCommands:
            Object.keys(installCommands).length > 0 ? installCommands : undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        saveDraft();
        setUser(null);
        setAuthRequiredError(true);
        setPublishError(
          data.error || "Please sign in to publish an extension. Your draft has been saved."
        );
        return;
      }
      if (!res.ok) {
        setPublishError(data.error || "Failed to publish extension");
        return;
      }
      clearDraft();
      router.push(`/items/${data.item.slug}`);
    } catch {
      setPublishError("Failed to submit listing.");
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/15 px-3 py-1 text-xs font-medium text-indigo-300 ring-1 ring-indigo-500/30">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Creator Publishing Studio</span>
        </div>
        <h1 className="text-2xl font-bold text-white sm:text-3xl">
          Publish a GitHub Skill, Plugin, MCP, or Artifact
        </h1>
        <p className="text-sm text-slate-400">
          Paste any public GitHub repository URL to auto-extract{" "}
          <code className="text-indigo-300">SKILL.md</code>,{" "}
          <code className="text-indigo-300">plugin.json</code>,{" "}
          <code className="text-indigo-300">mcp.json</code>, and{" "}
          <code className="text-indigo-300">README.md</code>, and run a static
          security audit before publishing for free on Skilly Store.
        </p>
      </div>

      {authChecked && !user && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3 text-xs text-amber-200">
            <Lock className="h-4 w-4 shrink-0 text-amber-300" />
            <span>
              Sign in or create a free Creator account to publish extensions under
              your handle.
            </span>
          </div>
          <Link
            href="/login?mode=signup&next=/submit"
            onClick={saveDraft}
            className="shrink-0 rounded-xl bg-emerald-500 px-4 py-2 text-center text-xs font-bold text-slate-950 hover:bg-emerald-400"
          >
            Sign In / Sign Up
          </Link>
        </div>
      )}

      {/* Step 1: GitHub Auto-Import */}
      <section className="space-y-4 rounded-2xl border border-indigo-500/30 bg-[#111622] p-6">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <GitBranch className="h-4 w-4 text-indigo-400" />
          <span>1. Auto-Import from GitHub Repository</span>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={githubInput}
            onChange={(e) => setGithubInput(e.target.value)}
            placeholder="https://github.com/owner/repo or owner/repo"
            className="flex-1 rounded-xl border border-slate-700 bg-[#090c14] px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
          />
          <button
            type="button"
            disabled={importing || !githubInput.trim()}
            onClick={() => handleImport()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-500 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-400 disabled:opacity-50"
          >
            {importing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            <span>{importing ? "Scanning Repo..." : "Fetch & Audit Repo"}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
          <span>Try live repo:</span>
          {[
            "https://github.com/obra/superpowers",
            "https://github.com/modelcontextprotocol/servers",
            "https://github.com/anthropics/skills",
          ].map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => handleImport(sample)}
              className="rounded-lg bg-slate-800 px-2.5 py-1 text-indigo-300 hover:bg-slate-700"
            >
              {sample.replace("https://github.com/", "")}
            </button>
          ))}
        </div>

        {importError && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
            {importError}
          </div>
        )}

        {trustGrade && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              <span>
                Security Audit Complete: <strong>Grade {trustGrade}</strong> (
                {trustScore}/100)
              </span>
            </div>
            {detectedFiles.length > 0 && (
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Detected: {detectedFiles.join(", ")}</span>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Step 2: Review & Monetization Form */}
      <form
        onSubmit={handlePublish}
        className="space-y-6 rounded-2xl border border-slate-800 bg-[#111622] p-6"
      >
        <h2 className="text-sm font-semibold text-white">
          2. Review &amp; Customize Listing
        </h2>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Extension Name *
            </label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Next.js SaaS Architect Skill"
              className="w-full rounded-xl border border-slate-700 bg-[#090c14] px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Author / GitHub Handle *
            </label>
            <input
              required
              value={authorHandle}
              onChange={(e) => setAuthorHandle(e.target.value)}
              placeholder="e.g., octocat"
              className="w-full rounded-xl border border-slate-700 bg-[#090c14] px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Extension Type
            </label>
            <select
              value={itemType}
              onChange={(e) => setItemType(e.target.value as ItemType)}
              className="w-full rounded-xl border border-slate-700 bg-[#090c14] px-3 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
            >
              <option value="skill">Skill (SKILL.md)</option>
              <option value="plugin">Plugin (plugin.json)</option>
              <option value="mcp">MCP Server</option>
              <option value="artifact">Artifact / Prompt Pack</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-[#090c14] px-3 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              License
            </label>
            <input
              value={license}
              onChange={(e) => setLicense(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-[#090c14] px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">
            Short Tagline *
          </label>
          <input
            required
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            placeholder="One crisp sentence explaining what this extension gives an AI agent."
            className="w-full rounded-xl border border-slate-700 bg-[#090c14] px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">
            Description
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Detailed capabilities, requirements, and workflow overview..."
            className="w-full rounded-xl border border-slate-700 bg-[#090c14] px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-2 block text-xs font-medium text-slate-300">
            Compatible AI Agents
          </label>
          <div className="flex flex-wrap gap-2">
            {ALL_AGENTS.map((agent) => {
              const active = compatibleAgents.includes(agent);
              return (
                <button
                  key={agent}
                  type="button"
                  onClick={() => toggleAgent(agent)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? "bg-indigo-500 text-white"
                      : "bg-slate-800 text-slate-300 hover:bg-slate-700"
                  }`}
                >
                  {agent}
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-emerald-500/25 bg-emerald-950/20 p-4 text-xs text-emerald-200">
          <strong>Open Launch Mode:</strong> All extensions are currently published{" "}
          <strong>100% Free</strong> to maximize audience growth and downloads. Paid
          creator tiers can be enabled anytime later.
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">
            Tags (comma separated)
          </label>
          <input
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            className="w-full rounded-xl border border-slate-700 bg-[#090c14] px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-300">
            README / SKILL.md Content
          </label>
          <textarea
            rows={6}
            value={readmeMarkdown}
            onChange={(e) => setReadmeMarkdown(e.target.value)}
            placeholder="# My Agent Skill..."
            className="w-full rounded-xl border border-slate-700 bg-[#090c14] px-3.5 py-2.5 font-mono text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        {publishError && (
          <div className="flex flex-col justify-between gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300 sm:flex-row sm:items-center">
            <span>{publishError}</span>
            {authRequiredError && (
              <Link
                href="/login?next=/submit"
                onClick={saveDraft}
                className="shrink-0 rounded-lg bg-emerald-500 px-3 py-1.5 text-center font-bold text-slate-950 hover:bg-emerald-400"
              >
                Sign In to Publish
              </Link>
            )}
          </div>
        )}

        <button
          type="submit"
          disabled={publishing}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:bg-indigo-400 disabled:opacity-50"
        >
          <Rocket className="h-4 w-4" />
          <span>{publishing ? "Publishing to Store..." : "Publish to Skilly Store"}</span>
        </button>
      </form>
    </div>
  );
}
