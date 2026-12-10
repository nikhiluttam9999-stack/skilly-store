import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck, Terminal } from "lucide-react";
import { GITHUB_REPO_URL, NPM_PACKAGE_URL, SITE_URL } from "@/lib/seo";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Hosted Remote MCP Server — Skilly Store",
  description:
    "Connect Skilly Store's hosted Streamable-HTTP MCP server (/api/mcp) in Claude.ai, Claude Code, Cursor, Antigravity, and Gemini CLI.",
  alternates: { canonical: `${SITE_URL}/mcp` },
};

export default function McpConnectorPage() {
  const endpoint = `${SITE_URL}/api/mcp`;
  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <header className="rounded-3xl border border-indigo-500/30 bg-gradient-to-br from-[#12182b] via-[#0d121f] to-[#0a1414] p-6 sm:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/15 px-3 py-1 text-xs font-semibold text-indigo-300 ring-1 ring-indigo-500/30">
          <Terminal className="h-3.5 w-3.5" />
          Streamable-HTTP Remote MCP · Read-Only Public Catalog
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

        <div className="mt-4 rounded-xl border border-slate-800 bg-[#090c14] p-4 font-mono text-xs text-emerald-300">
          Endpoint: {endpoint}
        </div>
      </header>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-[#111622] p-5 space-y-3">
          <h2 className="text-base font-semibold text-white">
            Claude Code CLI (Local Terminal)
          </h2>
          <pre className="overflow-x-auto rounded-xl border border-slate-800 bg-[#070a0f] p-3 text-xs text-emerald-300">
            <code>{`claude mcp add --transport http skilly-store ${endpoint}`}</code>
          </pre>
          <p className="text-xs text-slate-400">
            Verify connection anytime with <code>claude mcp list</code>.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#111622] p-5 space-y-3">
          <h2 className="text-base font-semibold text-white">
            Claude.ai Web &amp; Mobile Chat
          </h2>
          <ol className="list-decimal space-y-1.5 pl-4 text-xs text-slate-300">
            <li>Open <strong>Settings → Connectors → Add custom connector</strong>.</li>
            <li>Paste <code>{endpoint}</code> as the remote MCP URL.</li>
            <li>No API token or private GitHub secret is requested or stored.</li>
          </ol>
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
      </section>
    </div>
  );
}
