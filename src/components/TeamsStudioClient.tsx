"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Copy, Lock, ShieldCheck, Terminal } from "lucide-react";
import { PublicUser } from "@/lib/types";

interface SafePolicy {
  orgSlug: string;
  orgName: string;
  minTrustGrade: "A+" | "A" | "B" | "C";
  requireShaPin: boolean;
  allowedSlugs: string[];
  tokenPrefix: string;
  updatedAt: string;
}

export function TeamsStudioClient() {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [teams, setTeams] = useState<SafePolicy[]>([]);

  const [orgSlug, setOrgSlug] = useState("acme-eng");
  const [orgName, setOrgName] = useState("Acme Engineering");
  const [minTrustGrade, setMinTrustGrade] = useState<"A+" | "A" | "B" | "C">("A");
  const [requireShaPin, setRequireShaPin] = useState(true);
  const [allowedSlugs, setAllowedSlugs] = useState(
    "superpowers-engineering-skill, paramchoudhary-resumeskills, reactive-resume-skills"
  );
  const [orgToken, setOrgToken] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedCmd, setCopiedCmd] = useState(false);

  const loadData = async () => {
    try {
      const me = await fetch("/api/auth/me", { cache: "no-store" }).then((r) => r.json());
      setUser(me.user || null);
      if (me.user) {
        const res = await fetch("/api/teams", { cache: "no-store" });
        if (res.ok) {
          const d = await res.json();
          setTeams(d.teams || []);
          if (d.teams?.[0]) {
            const p = d.teams[0] as SafePolicy;
            setOrgSlug(p.orgSlug);
            setOrgName(p.orgName);
            setMinTrustGrade(p.minTrustGrade);
            setRequireShaPin(p.requireShaPin);
            setAllowedSlugs(p.allowedSlugs.join(", "));
          }
        }
      }
    } catch {
      // ignore
    } finally {
      setLoaded(true);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSave = async (e: React.FormEvent, rotateToken = false) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/teams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orgSlug,
          orgName,
          minTrustGrade,
          requireShaPin,
          allowedSlugs,
          rotateToken,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(d.error || "Failed to save organization policy.");
      } else {
        if (d.orgToken) setOrgToken(d.orgToken);
        await loadData();
      }
    } catch {
      setError("Network error saving policy.");
    } finally {
      setSaving(false);
    }
  };

  const cliPolicyCmd = `SKILLY_ORG_TOKEN="${orgToken || "<YOUR_ORG_TOKEN>"}" npx skilly-store install paramchoudhary-resumeskills --org ${orgSlug} --agent claude-code`;

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <header className="rounded-3xl border border-indigo-500/30 bg-gradient-to-br from-[#12182b] via-[#0d121f] to-[#0a1414] p-6 sm:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
          <ShieldCheck className="h-3.5 w-3.5" />
          Skilly Teams · Enterprise Agent Governance
        </span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-white">
          Private Org Registry, SHA Pinning &amp; Allowlists
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-300">
          Stop unreviewed GitHub <code className="text-emerald-300">SKILL.md</code> prompts and mutable <code className="text-emerald-300">HEAD</code> MCP code from entering developer laptops. Enforce one security policy across Antigravity, Claude Code, Cursor, Gemini CLI, Codex, and Windsurf.
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-800 bg-[#0b0f18]/90 p-4">
            <p className="text-xs font-semibold text-emerald-300">Community / OSS</p>
            <p className="mt-1 text-2xl font-bold text-white">$0</p>
            <p className="mt-1 text-xs text-slate-400">
              Public registry, Scanner v2 checks, README badges &amp; `.well-known/skills`.
            </p>
          </div>
          <div className="rounded-2xl border border-indigo-500/40 bg-[#10162b] p-4">
            <p className="text-xs font-semibold text-indigo-300">Teams Allowlist</p>
            <p className="mt-1 text-2xl font-bold text-white">$299<span className="text-xs font-normal text-slate-400">/mo</span></p>
            <p className="mt-1 text-xs text-slate-300">
              Org allowlists, minimum Trust Grade gates, `SKILLY_ORG_TOKEN` CLI enforcement &amp; commit-SHA pinning.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-[#0b0f18]/90 p-4">
            <p className="text-xs font-semibold text-amber-300">Direct B2B Sponsor</p>
            <p className="mt-1 text-2xl font-bold text-white">$1,500<span className="text-xs font-normal text-slate-400">/mo</span></p>
            <p className="mt-1 text-xs text-slate-400">
              High-intent DevTools category sponsorships + verified MCP placement (no AdSense clutter).
            </p>
          </div>
        </div>
      </header>

      <section className="rounded-2xl border border-slate-800 bg-[#111622] p-6">
        <h2 className="text-lg font-semibold text-white">
          Configure Your Organization Policy (Live Beta)
        </h2>
        <p className="mt-1 text-xs text-slate-400">
          Create an allowlist policy and verify enforcement immediately with{" "}
          <code className="text-emerald-300">npx skilly-store install --org</code>.
        </p>

        {!loaded ? (
          <p className="mt-4 text-xs text-slate-400">Loading workspace...</p>
        ) : !user ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#0b0f18] p-4 text-xs">
            <span className="inline-flex items-center gap-2 text-slate-300">
              <Lock className="h-4 w-4 text-emerald-400" />
              Sign in to create and manage an organization policy token.
            </span>
            <Link
              href="/login?next=/teams"
              className="rounded-lg bg-emerald-500 px-4 py-2 font-semibold text-slate-950 hover:bg-emerald-400"
            >
              Sign In to Configure
            </Link>
          </div>
        ) : (
          <form onSubmit={(e) => handleSave(e, false)} className="mt-5 space-y-4 text-xs">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-1">
                <span className="text-slate-300">Organization Slug</span>
                <input
                  type="text"
                  required
                  value={orgSlug}
                  onChange={(e) => setOrgSlug(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-[#090c14] px-3 py-2 text-white focus:border-emerald-500 focus:outline-none"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-slate-300">Organization Name</span>
                <input
                  type="text"
                  required
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-[#090c14] px-3 py-2 text-white focus:border-emerald-500 focus:outline-none"
                />
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-1">
                <span className="text-slate-300">Minimum Required Trust Grade</span>
                <select
                  value={minTrustGrade}
                  onChange={(e) => setMinTrustGrade(e.target.value as "A+" | "A" | "B" | "C")}
                  className="w-full rounded-xl border border-slate-700 bg-[#090c14] px-3 py-2 text-white focus:border-emerald-500 focus:outline-none"
                >
                  <option value="A+">Grade A+ Only (Deep-Scanned Clean)</option>
                  <option value="A">Grade A or higher</option>
                  <option value="B">Grade B or higher (Allows Metadata-Only)</option>
                  <option value="C">Grade C or higher</option>
                </select>
              </label>
              <label className="flex items-center gap-2 pt-5 text-slate-200">
                <input
                  type="checkbox"
                  checked={requireShaPin}
                  onChange={(e) => setRequireShaPin(e.target.checked)}
                  className="h-4 w-4 accent-emerald-500"
                />
                <span>Require SHA-256 lockfile pinning on CLI installs</span>
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-slate-300">
                Approved Extension Slugs (comma-separated, leave blank to allow any meeting Trust Grade)
              </span>
              <textarea
                rows={2}
                value={allowedSlugs}
                onChange={(e) => setAllowedSlugs(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-[#090c14] px-3 py-2 text-white focus:border-emerald-500 focus:outline-none"
              />
            </label>

            {error && <p className="text-rose-300">{error}</p>}

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-emerald-500 px-5 py-2.5 font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save Policy"}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={(e) => handleSave(e, true)}
                className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2.5 font-semibold text-slate-200 hover:bg-slate-700"
              >
                Rotate SKILLY_ORG_TOKEN
              </button>
            </div>
          </form>
        )}

        {(orgToken || teams.length > 0) && (
          <div className="mt-6 space-y-3 rounded-xl border border-emerald-500/30 bg-[#0b1218] p-4 text-xs">
            <div className="flex items-center gap-2 font-semibold text-emerald-300">
              <Terminal className="h-4 w-4" />
              <span>Enforce Policy via Skilly Store CLI</span>
            </div>
            {orgToken && (
              <p className="text-amber-300">
                Save this token now (shown once): <code className="text-white">{orgToken}</code>
              </p>
            )}
            <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#070a0f] px-3 py-2">
              <code className="overflow-x-auto whitespace-nowrap font-mono text-[11px] text-emerald-300">
                {cliPolicyCmd}
              </code>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(cliPolicyCmd);
                    setCopiedCmd(true);
                    setTimeout(() => setCopiedCmd(false), 1800);
                  } catch {}
                }}
                className="inline-flex shrink-0 items-center gap-1 rounded bg-slate-800 px-2.5 py-1 text-[11px] text-slate-200 hover:bg-slate-700"
              >
                {copiedCmd ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                <span>{copiedCmd ? "Copied" : "Copy"}</span>
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
