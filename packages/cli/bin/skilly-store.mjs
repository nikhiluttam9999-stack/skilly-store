#!/usr/bin/env node

import fs from "fs";
import os from "os";
import path from "path";
import { execFileSync } from "child_process";

const VERSION = "0.1.0";
const STORE_URL = (process.env.SKILLY_STORE_URL || "https://skilly-store.vercel.app").replace(/\/+$/, "");
const SLUG_RE = /^[a-z0-9][a-z0-9._-]{0,80}$/;

function printHelp() {
  console.log(`skilly-store v${VERSION} — Verified AI Skills & MCP Installer

Usage:
  skilly-store search <query>                  Search Skilly Store catalog
  skilly-store inspect <slug>                  Inspect trust grade, GitHub source, and commands
  skilly-store install <slug> [options]        Install a verified skill/rule locally

Options:
  --agent, -a <name>   antigravity (default), claude-code, cursor, gemini-cli, codex, windsurf
  --dry-run            Preview target directory and source without writing files
  --help, -h           Show help
  --version, -v        Print version
`);
}

function parseArgs(argv) {
  const args = argv.slice(2);
  const positionals = [];
  const flags = { agent: "antigravity", dryRun: false, help: false, version: false };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--help" || a === "-h") flags.help = true;
    else if (a === "--version" || a === "-v") flags.version = true;
    else if (a === "--dry-run") flags.dryRun = true;
    else if (a === "--agent" || a === "-a") {
      flags.agent = (args[i + 1] || "antigravity").toLowerCase();
      i++;
    } else if (a.startsWith("--agent=")) {
      flags.agent = a.slice("--agent=".length).toLowerCase();
    } else {
      positionals.push(a);
    }
  }
  return { command: positionals[0] || "", target: positionals.slice(1).join(" "), flags };
}

function getAgentInstallDir(agent, slug, itemType) {
  const safeSlug = path.basename(slug);
  const home = os.homedir();
  const cwd = process.cwd();
  if (itemType === "mcp") {
    return path.join(home, ".mcp-servers", safeSlug);
  }
  if (agent.includes("claude")) {
    return itemType === "plugin"
      ? path.join(home, ".claude", "plugins", safeSlug)
      : path.join(home, ".claude", "skills", safeSlug);
  }
  if (agent.includes("cursor")) {
    return path.join(cwd, ".cursor", itemType === "artifact" ? "rules" : "skills", safeSlug);
  }
  if (agent.includes("gemini")) {
    return path.join(home, ".gemini", "skills", safeSlug);
  }
  if (agent.includes("codex")) {
    return path.join(home, ".codex", "skills", safeSlug);
  }
  if (agent.includes("windsurf")) {
    return path.join(cwd, ".windsurf", "rules", safeSlug);
  }
  return path.join(home, ".gemini", "config", "skills", safeSlug);
}

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": `skilly-store-cli/${VERSION}` },
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) {
    const errBody = await res.text().catch(() => "");
    throw new Error(`HTTP ${res.status} from ${url}${errBody ? `: ${errBody.slice(0, 160)}` : ""}`);
  }
  return res.json();
}

function parseGitHubRepoUrl(githubUrl) {
  const m = String(githubUrl || "").match(
    /^https?:\/\/(?:www\.)?github\.com\/([a-zA-Z0-9_.-]+)\/([a-zA-Z0-9_.-]+?)(?:\.git|\/.*)?$/i
  );
  if (!m) return null;
  return { owner: m[1], repo: m[2], cloneUrl: `https://github.com/${m[1]}/${m[2]}.git` };
}

async function runSearch(query) {
  if (!query) {
    console.error("Usage: skilly-store search <query>");
    process.exit(1);
  }
  const data = await fetchJson(`${STORE_URL}/api/items?q=${encodeURIComponent(query)}&limit=10`);
  const items = Array.isArray(data.items) ? data.items : [];
  if (items.length === 0) {
    console.log(`No extensions matched "${query}".`);
    return;
  }
  for (const item of items) {
    console.log(`${item.slug}  [${item.itemType.toUpperCase()} | Grade ${item.trustGrade}]  ${item.name}`);
    console.log(`  Source: ${item.githubUrl}`);
  }
}

async function runInspect(slug) {
  if (!SLUG_RE.test(slug)) {
    console.error(`Invalid slug "${slug}". Pass a Skilly Store slug like paramchoudhary-resumeskills.`);
    process.exit(1);
  }
  const { listing } = await fetchJson(`${STORE_URL}/api/items/${encodeURIComponent(slug)}`);
  console.log(`${listing.name} (${listing.slug})`);
  console.log(`Type:       ${listing.itemType}`);
  console.log(`Publisher:  @${listing.authorHandle}`);
  console.log(`Trust:      Grade ${listing.trustGrade} (${listing.trustScore}/100)`);
  console.log(`License:    ${listing.license}`);
  console.log(`GitHub:     ${listing.githubUrl}`);
  console.log("\nSecurity Scan:");
  for (const f of listing.securityFlags || []) {
    console.log(`  - [${String(f.severity).toUpperCase()}] ${f.rule}: ${f.detail}`);
  }
  console.log("\nVerified Install Commands:");
  for (const [agent, cmd] of Object.entries(listing.installCommands || {})) {
    console.log(`  ${agent}: ${cmd}`);
  }
}

async function runInstall(slug, flags) {
  if (!SLUG_RE.test(slug)) {
    console.error(`Invalid slug "${slug}". Run "skilly-store search <term>" to find the exact slug.`);
    process.exit(1);
  }

  const { listing } = await fetchJson(`${STORE_URL}/api/items/${encodeURIComponent(slug)}`);
  const repoInfo = parseGitHubRepoUrl(listing.githubUrl);
  const destDir = getAgentInstallDir(flags.agent, listing.slug, listing.itemType);

  console.log(`Extension:  ${listing.name} (${listing.slug})`);
  console.log(`Trust:      Grade ${listing.trustGrade} (${listing.trustScore}/100)`);
  console.log(`GitHub:     ${listing.githubUrl}`);
  console.log(`Target:     ${destDir}`);

  if (flags.dryRun) {
    console.log("\n[dry-run] No files written.");
    return;
  }

  if (listing.itemType === "mcp") {
    console.log("\nMCP servers run locally via your agent config. Verified setup command:");
    const cmd =
      listing.installCommands?.[Object.keys(listing.installCommands || {}).find((k) => k.toLowerCase().includes(flags.agent)) || "Antigravity"] ||
      `git clone --depth 1 ${repoInfo?.cloneUrl || listing.githubUrl} "${destDir}"`;
    console.log(`  ${cmd}`);
    return;
  }

  if (fs.existsSync(destDir)) {
    console.log(`\nAlready exists at ${destDir}. Remove or pull updates manually to avoid overwriting.`);
    return;
  }

  fs.mkdirSync(path.dirname(destDir), { recursive: true });
  if (repoInfo) {
    try {
      execFileSync("git", ["clone", "--depth", "1", repoInfo.cloneUrl, destDir], {
        stdio: "inherit",
      });
      console.log(`\nInstalled ${listing.name} into ${destDir}`);
      return;
    } catch {
      // Fall back to writing SKILL.md if git is unavailable
    }
  }

  fs.mkdirSync(destDir, { recursive: true });
  const targetFile = path.join(destDir, "SKILL.md");
  const content = `---\nname: ${listing.slug}\ndescription: "${String(listing.tagline || "").replace(/"/g, '\\"')}"\n---\n\n${listing.readmeMarkdown || listing.description}\n`;
  fs.writeFileSync(targetFile, content, "utf8");
  console.log(`\nSaved ${targetFile}`);
}

async function main() {
  const { command, target, flags } = parseArgs(process.argv);
  if (flags.version) {
    console.log(VERSION);
    return;
  }
  if (flags.help || !command) {
    printHelp();
    return;
  }

  if (command === "search") await runSearch(target);
  else if (command === "inspect") await runInspect(target);
  else if (command === "install") await runInstall(target, flags);
  else {
    console.error(`Unknown command: ${command}`);
    printHelp();
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("skilly-store error:", err instanceof Error ? err.message : String(err));
  process.exit(1);
});
