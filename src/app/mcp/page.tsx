import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Lock, ShieldCheck, Terminal } from "lucide-react";
import {
  buildCursorDeeplink,
  buildVsCodeDeeplink,
  CHATGPT_PLUGIN_URL,
  CLAUDE_CONNECTORS_SETTINGS_URL,
  GLAMA_CONNECTOR_URL,
  MCP_REGISTRY_URL,
} from "@/lib/mcp-deeplinks";
import { GITHUB_REPO_URL, NPM_PACKAGE_URL, SITE_URL } from "@/lib/seo";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Hosted Remote MCP Server — Skilly Store",
  description:
    "One-click install Skilly Store's hosted Streamable-HTTP MCP server in Cursor, VS Code, Claude Code, and Claude.ai (with OAuth 2.1 PKCE).",
  alternates: { canonical: `${SITE_URL}/mcp` },
};

export default function McpConnectorPage() {
  const endpoint = `${SITE_URL}/api/mcp`;
  const oauthEndpoint = `${SITE_URL}/api/mcp?oauth=required`;
  const cursorHref = buildCursorDeeplink("skilly-store", { type: "http", url: endpoint });
  const vscodeHref = buildVsCodeDeeplink("skilly-store", { type: "http", url: endpoint });

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <header className="rounded-3xl border border-indigo-500/30 bg-gradient-to-br from-[#12182b] via-[#0d121f] to-[#0a1414] p-6 sm:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/15 px-3 py-1 text-xs font-semibold text-indigo-300 ring-1 ring-indigo-500/30">
          <Terminal className="h-3.5 w-3.5" />
          Streamable-HTTP Remote MCP · OAuth 2.1 PKCE Ready
        </span>
        <h1 className="mt-3 text-2xl font-bold text-white sm:text-3xl">
          Skilly Store Remote MCP Server
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-300">
          Open-source MCP endpoint maintained by Skilly Store ({" "}
          <a
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-emerald-300 hover:underline"
          >
            GitHub source
          </a>{" "}
          ·{" "}
          <a
            href={NPM_PACKAGE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-emerald-300 hover:underline"
          >
            npm CLI
          </a>
          ). Searches 2,732+ extensions, inspects public GitHub repositories without requiring a PAT, and runs Scanner v2 security checks directly inside your AI client.
        </p>

        <div className="mt-5 flex flex-wrap gap-2.5 text-xs">
          <a
            href={CHATGPT_PLUGIN_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2.5 font-bold text-slate-950 transition hover:bg-emerald-400"
          >
            <span>Install in ChatGPT</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
          <a
            href={cursorHref}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2.5 font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
          >
            <span>1-Click Install in Cursor</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
          <a
            href={vscodeHref}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/40 bg-sky-500/15 px-4 py-2.5 font-semibold text-sky-200 transition hover:bg-sky-500/25"
          >
            <span>1-Click Install in VS Code</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
          <a
            href={CLAUDE_CONNECTORS_SETTINGS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/40 bg-indigo-500/15 px-4 py-2.5 font-semibold text-indigo-200 transition hover:bg-indigo-500/25"
          >
            <span>Open Claude.ai Connectors</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
          <span className="font-semibold text-slate-300">Verified Listings:</span>
          <a
            href={GLAMA_CONNECTOR_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg border border-slate-700 bg-[#090c14] px-2.5 py-1 text-emerald-300 hover:border-emerald-500/40"
          >
            Glama Directory (TDQS A) ↗
          </a>
          <a
            href={MCP_REGISTRY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg border border-slate-700 bg-[#090c14] px-2.5 py-1 text-sky-300 hover:border-sky-500/40"
          >
            Official MCP Registry ↗
          </a>
        </div>

        <div className="mt-4 space-y-2 rounded-xl border border-slate-800 bg-[#090c14] p-4 font-mono text-xs text-emerald-300">
          <div>Public Endpoint: {endpoint}</div>
          <div className="text-indigo-300">OAuth 2.1 Enforced: {oauthEndpoint}</div>
        </div>
      </header>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-[#111622] p-5 space-y-3">
          <h2 className="text-base font-semibold text-white">
            Claude Code CLI &amp; Plugin Marketplace
          </h2>
          <pre className="overflow-x-auto rounded-xl border border-slate-800 bg-[#070a0f] p-3 text-xs text-emerald-300">
            <code>{`claude mcp add --transport http skilly-store ${endpoint}`}</code>
          </pre>
          <pre className="overflow-x-auto rounded-xl border border-slate-800 bg-[#070a0f] p-3 text-xs text-indigo-300">
            <code>{`/plugin marketplace add nikhiluttam9999-stack/skilly-store\n/plugin install skilly-store@skilly-store`}</code>
          </pre>
          <p className="text-xs text-slate-400">
            Verify anytime with <code>claude mcp list</code> or install the full plugin bundle (connector + audit skill).
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#111622] p-5 space-y-3">
          <h2 className="text-base font-semibold text-white">
            Claude.ai Web &amp; Mobile Chat
          </h2>
          <ol className="list-decimal space-y-1.5 pl-4 text-xs text-slate-300">
            <li>
              Click <strong>Open Claude.ai Connectors</strong> (<strong>Settings → Connectors → Add custom connector</strong>).
            </li>
            <li>
              Paste <code>{endpoint}</code> (or <code>{oauthEndpoint}</code> for OAuth 2.1 PKCE consent popup).
            </li>
            <li>Approve read-only access—no GitHub secrets or private tokens are stored.</li>
          </ol>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-800 bg-[#111622] p-6 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-indigo-300">
          <Lock className="h-4 w-4" />
          <span>OAuth 2.1 PKCE Discovery Endpoints (Anthropic Directory Ready)</span>
        </div>
        <div className="grid gap-2 text-xs font-mono text-slate-300 sm:grid-cols-2">
          <div className="rounded-lg border border-slate-800 bg-[#090c14] p-2.5">
            /.well-known/oauth-protected-resource
          </div>
          <div className="rounded-lg border border-slate-800 bg-[#090c14] p-2.5">
            /.well-known/oauth-authorization-server
          </div>
          <div className="rounded-lg border border-slate-800 bg-[#090c14] p-2.5">
            POST /api/oauth/register (RFC 7591)
          </div>
          <div className="rounded-lg border border-slate-800 bg-[#090c14] p-2.5">
            GET /api/oauth/authorize (S256 PKCE)
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-emerald-500/25 bg-[#111622] p-6 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-emerald-300">
          <ShieldCheck className="h-4 w-4" />
          <span>Exposed Tools &amp; Security Guarantees</span>
        </div>
        <ul className="space-y-2 text-xs text-slate-300">
          <li><code>search_extensions</code> — Query extensions by keyword, type, AI client, or minimum Trust Grade.</li>
          <li><code>inspect_extension</code> — Fetch full <code>SKILL.md</code> / README docs, security flags, and <code>contentSha256</code>.</li>
          <li><code>audit_skill_content</code> — Run Scanner v2 prompt-injection &amp; shell-risk checks on pasted text.</li>
          <li><code>fetch_public_github_repo</code> — Fetch &amp; scan public GitHub <code>SKILL.md</code>/<code>README.md</code> files (no PAT needed; private repos require your own GitHub Connector/PAT).</li>
          <li><code>get_starter_pack</code> — Pull curated A+ starter bundles (<Link href="/packs/claude-code-essentials" className="text-emerald-300 hover:underline">view packs</Link>).</li>
        </ul>
        <div className="mt-4 rounded-xl border border-slate-800 bg-[#090c14] p-4 text-xs text-slate-300 space-y-2">
          <p className="font-semibold text-white">
            Open-Source Scanner v2 Methodology &amp; Publisher Verification
          </p>
          <p>
            Every exposed tool sets MCP <code>readOnlyHint: true</code> and <code>destructiveHint: false</code>. Trust Grades (<strong>A+</strong> ≥ 95, <strong>A</strong> ≥ 80, <strong>B</strong> ≥ 60, <strong>C</strong> &lt; 60) are computed deterministically across 12 static rules—covering pipe-to-shell scripts, destructive filesystem deletes, base64 payload execution, prompt-injection override directives, zero-width Unicode steganography, sensitive credential paths, webhook/IP exfiltration endpoints, dynamic eval, subprocess spawns, and npm install hooks.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <a
              href={`${GITHUB_REPO_URL}/blob/main/src/lib/security-scanner.ts`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-300 hover:underline"
            >
              Inspect security-scanner.ts on GitHub ↗
            </a>
            <Link href="/privacy" className="text-slate-300 hover:underline">
              Privacy Policy
            </Link>
            <Link href="/company" className="text-slate-300 hover:underline">
              Publisher: LUPIX AI (hello@lupixai.com)
            </Link>
            <a
              href={NPM_PACKAGE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-300 hover:underline"
            >
              npm CLI Provenance ↗
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
