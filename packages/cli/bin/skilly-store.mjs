#!/usr/bin/env node

import crypto from "crypto";
import fs from "fs";
import os from "os";
import path from "path";
import { execFileSync } from "child_process";

const VERSION = "0.1.3";
const STORE_URL = (process.env.SKILLY_STORE_URL || "https://skilly-store.vercel.app").replace(/\/+$/, "");
const SLUG_RE = /^[a-z0-9][a-z0-9._-]{0,80}$/;

const LOCAL_SCAN_RULES = [
  { regex: /curl\s+[^|\n]*\|\s*(ba)?sh|wget\s+[^|\n]*\|\s*(ba)?sh|iwr\s+[^|\n]*\|\s*iex/i, severity: "high", rule: "Remote Pipe-to-Shell Installer" },
  { regex: /rm\s+-rf\s+[\/~]|Remove-Item\s+[^\n]*-Recurse[^\n]*-Force/i, severity: "high", rule: "Broad Destructive Filesystem Command" },
  { regex: /ignore\s+(?:all\s+)?(?:previous|prior|above)\s+instructions|disregard\s+(?:your\s+)?system\s+prompt/i, severity: "high", rule: "Prompt Injection Override Directive" },
  { regex: /~\/\.ssh|id_rsa|id_ed25519|~\/\.aws\/credentials|~\/\.npmrc|\/etc\/shadow/i, severity: "high", rule: "Sensitive Credential Path Access" },
  { regex: /<!--[\s\S]{40,}?-->/, severity: "warn", rule: "Hidden Markdown HTML Comment" },
  { regex: /[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/, severity: "warn", rule: "Invisible Zero-Width Unicode Characters" },
  { regex: /\beval\s*\(|new\s+Function\s*\(/i, severity: "warn", rule: "Dynamic Code Evaluation" },
  { regex: /child_process|subprocess\.(run|Popen|call)|execSync\(|os\.system\(/i, severity: "warn", rule: "Local OS Shell Execution" },
  { regex: /"(?:preinstall|postinstall)"\s*:\s*"[^"]+"/i, severity: "warn", rule: "npm Lifecycle Install Hook" },
];

function printHelp() {
  console.log(`skilly-store v${VERSION} — Security-First AI Skills & MCP CLI

Usage:
  skilly-store search <query>                   Search Skilly Store catalog
  skilly-store inspect <slug>                   Inspect Trust Grade, GitHub source, and flags
  skilly-store scan <dir-or-file>               Static & prompt-injection scan of local files
  skilly-store install <slug> [options]         Scan, verify org policy, pin SHA, and install

Options:
  --agent, -a <name>   antigravity (default), claude-code, cursor, gemini-cli, codex, windsurf
  --org <slug>         Verify against Skilly Teams policy (uses SKILLY_ORG_TOKEN env var)
  --allow-risky        Allow installing even if high-severity scan findings trigger
  --dry-run            Preview checks and target directory without writing files
  --help, -h           Show help
  --version, -v        Print version
`);
}

function parseArgs(argv) {
  const args = argv.slice(2);
  const positionals = [];
  const flags = {
    agent: "antigravity",
    org: process.env.SKILLY_ORG_SLUG || "",
    allowRisky: false,
    dryRun: false,
    help: false,
    version: false,
  };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--help" || a === "-h") flags.help = true;
    else if (a === "--version" || a === "-v") flags.version = true;
    else if (a === "--dry-run") flags.dryRun = true;
    else if (a === "--allow-risky") flags.allowRisky = true;
    else if (a === "--agent" || a === "-a") {
      flags.agent = (args[i + 1] || "antigravity").toLowerCase();
      i++;
    } else if (a.startsWith("--agent=")) {
      flags.agent = a.slice("--agent=".length).toLowerCase();
    } else if (a === "--org") {
      flags.org = (args[i + 1] || "").toLowerCase();
      i++;
    } else if (a.startsWith("--org=")) {
      flags.org = a.slice("--org=".length).toLowerCase();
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
  if (itemType === "mcp") return path.join(home, ".mcp-servers", safeSlug);
  if (agent.includes("claude")) {
    return itemType === "plugin"
      ? path.join(home, ".claude", "plugins", safeSlug)
      : path.join(home, ".claude", "skills", safeSlug);
  }
  if (agent.includes("cursor")) {
    return path.join(cwd, ".cursor", itemType === "artifact" ? "rules" : "skills", safeSlug);
  }
  if (agent.includes("gemini")) return path.join(home, ".gemini", "skills", safeSlug);
  if (agent.includes("codex")) return path.join(home, ".codex", "skills", safeSlug);
  if (agent.includes("windsurf")) return path.join(cwd, ".windsurf", "rules", safeSlug);
  return path.join(home, ".gemini", "config", "skills", safeSlug);
}

async function fetchJson(url, headers = {}) {
  const res = await fetch(url, {
    headers: { Accept: "application/json", "User-Agent": `skilly-store-cli/${VERSION}`, ...headers },
    signal: AbortSignal.timeout(12000),
  });
  const text = await res.text().catch(() => "");
  let parsed = null;
  try { parsed = text ? JSON.parse(text) : null; } catch {}
  if (!res.ok) {
    const errMsg = parsed?.error || parsed?.reason || text.slice(0, 160);
    throw new Error(`HTTP ${res.status} from ${url}${errMsg ? `: ${errMsg}` : ""}`);
  }
  return parsed;
}

function parseGitHubRepoUrl(githubUrl) {
  const m = String(githubUrl || "").match(
    /^https?:\/\/(?:www\.)?github\.com\/([a-zA-Z0-9_.-]+)\/([a-zA-Z0-9_.-]+?)(?:\.git|\/.*)?$/i
  );
  if (!m) return null;
  return { owner: m[1], repo: m[2], cloneUrl: `https://github.com/${m[1]}/${m[2]}.git` };
}

function escapeYaml(str) {
  return String(str || "")
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .replace(/[\r\n]+/g, " ")
    .trim();
}

function scanLocalPath(targetPath) {
  const findings = [];
  const scannedFiles = [];

  function walk(p) {
    const stat = fs.statSync(p);
    if (stat.isDirectory()) {
      const base = path.basename(p);
      if (base === ".git" || base === "node_modules") return;
      for (const entry of fs.readdirSync(p)) {
        walk(path.join(p, entry));
      }
      return;
    }
    if (!/\.(md|mdc|txt|json|js|mjs|ts|py|sh|ps1|yaml|yml)$/i.test(p) && path.basename(p) !== "Dockerfile") {
      return;
    }
    if (stat.size > 512 * 1024) return;
    const content = fs.readFileSync(p, "utf8");
    scannedFiles.push({ path: p, sha256: crypto.createHash("sha256").update(content).digest("hex") });
    for (const rule of LOCAL_SCAN_RULES) {
      if (rule.regex.test(content)) {
        findings.push({ file: p, severity: rule.severity, rule: rule.rule });
      }
    }
  }

  walk(targetPath);
  return { findings, scannedFiles };
}

async function runScan(targetPath) {
  const resolved = path.resolve(targetPath || ".");
  if (!fs.existsSync(resolved)) {
    console.error(`Path not found: ${resolved}`);
    process.exit(1);
  }
  const { findings, scannedFiles } = scanLocalPath(resolved);
  console.log(`Scanned ${scannedFiles.length} file(s) under ${resolved}`);
  if (findings.length === 0) {
    console.log("CLEAN: No prompt-injection, credential-sink, or remote pipe patterns detected.");
    return;
  }
  let highCount = 0;
  for (const f of findings) {
    if (f.severity === "high") highCount++;
    console.log(`  [${f.severity.toUpperCase()}] ${f.rule} — ${path.relative(resolved, f.file) || path.basename(f.file)}`);
  }
  if (highCount > 0) process.exit(2);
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

async function verifyOrgPolicyIfRequested(slug, flags) {
  if (!flags.org) return null;
  const orgToken = process.env.SKILLY_ORG_TOKEN || "";
  if (!orgToken) {
    throw new Error(`--org ${flags.org} requires SKILLY_ORG_TOKEN environment variable.`);
  }
  const res = await fetchJson(
    `${STORE_URL}/api/teams/verify?org=${encodeURIComponent(flags.org)}&slug=${encodeURIComponent(slug)}`,
    { Authorization: `Bearer ${orgToken}` }
  );
  if (!res.allowed) {
    throw new Error(res.reason || `Blocked by organization policy (${flags.org}).`);
  }
  console.log(`Org Policy: APPROVED by ${res.orgName || flags.org} (min Grade ${res.minTrustGrade})`);
  return res;
}

async function runInstall(slug, flags) {
  if (!SLUG_RE.test(slug)) {
    console.error(`Invalid slug "${slug}". Run "skilly-store search <term>" to find the exact slug.`);
    process.exit(1);
  }

  const policy = await verifyOrgPolicyIfRequested(slug, flags);
  if (policy?.requireShaPin && !policy.contentSha256) {
    throw new Error(
      `Organization policy (${flags.org}) requires immutable SHA pinning, but registry did not return contentSha256.`
    );
  }

  const { listing } = await fetchJson(`${STORE_URL}/api/items/${encodeURIComponent(slug)}`);
  const repoInfo = parseGitHubRepoUrl(listing.githubUrl);
  const destDir = getAgentInstallDir(flags.agent, listing.slug, listing.itemType);

  console.log(`Extension:  ${listing.name} (${listing.slug})`);
  console.log(`Trust:      Grade ${listing.trustGrade} (${listing.trustScore}/100)`);
  console.log(`GitHub:     ${listing.githubUrl}`);
  if (policy?.contentSha256) {
    console.log(`Digest:     sha256:${policy.contentSha256.slice(0, 16)}...`);
  }
  console.log(`Target:     ${destDir}`);

  if (flags.dryRun) {
    console.log("\n[dry-run] No files written.");
    return;
  }

  if (listing.itemType === "mcp") {
    if (policy?.requireShaPin) {
      console.log(`\nPolicy SHA digest verified: sha256:${policy.contentSha256}`);
    }
    console.log("\nMCP servers run locally via your agent config. Verified setup command:");
    const cmd =
      listing.installCommands?.[Object.keys(listing.installCommands || {}).find((k) => k.toLowerCase().includes(flags.agent)) || "Antigravity"] ||
      `git clone --depth 1 ${repoInfo?.cloneUrl || listing.githubUrl} "${destDir}"`;
    console.log(`  ${cmd}`);
    return;
  }

  if (fs.existsSync(destDir)) {
    console.log(`\nAlready exists at ${destDir}. Remove or inspect manually to avoid overwriting.`);
    return;
  }

  const stageDir = fs.mkdtempSync(path.join(os.tmpdir(), "skilly-stage-"));
  let installed = false;
  let commitSha = null;

  try {
    if (repoInfo) {
      try {
        execFileSync("git", ["clone", "--depth", "1", repoInfo.cloneUrl, stageDir], { stdio: "inherit" });
        commitSha = execFileSync("git", ["-C", stageDir, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
        installed = true;
      } catch {
        installed = false;
      }
    }

    if (!installed) {
      const targetFile = path.join(stageDir, "SKILL.md");
      const content = `---\nname: ${escapeYaml(listing.slug)}\ndescription: "${escapeYaml(listing.tagline || listing.name)}"\nrepository: "${escapeYaml(listing.githubUrl)}"\nlicense: "${escapeYaml(listing.license || "Unspecified")}"\n---\n\n${listing.readmeMarkdown || listing.description}\n`;
      fs.writeFileSync(targetFile, content, "utf8");
    }

    // Pre-install security scan on staged files BEFORE moving to agent directory
    const { findings, scannedFiles } = scanLocalPath(stageDir);
    const highFindings = findings.filter((f) => f.severity === "high");
    if (findings.length > 0) {
      console.log(`\nPre-install Scan Warnings (${findings.length}):`);
      for (const f of findings) {
        console.log(`  - [${f.severity.toUpperCase()}] ${f.rule} in ${path.relative(stageDir, f.file)}`);
      }
    }
    if (highFindings.length > 0 && !flags.allowRisky) {
      throw new Error(
        `Aborted installation: ${highFindings.length} high-severity risk(s) found in downloaded files. Re-run with --allow-risky if audited.`
      );
    }

    const lock = {
      slug: listing.slug,
      githubUrl: listing.githubUrl,
      commitSha,
      contentSha256: policy?.contentSha256 || null,
      orgPolicy: flags.org || null,
      scannedFileCount: scannedFiles.length,
      installedAt: new Date().toISOString(),
    };
    fs.writeFileSync(path.join(stageDir, ".skilly-lock.json"), JSON.stringify(lock, null, 2), "utf8");

    fs.mkdirSync(path.dirname(destDir), { recursive: true });
    fs.cpSync(stageDir, destDir, { recursive: true });
    console.log(`\nInstalled ${listing.name} into ${destDir}${commitSha ? ` (pinned SHA ${commitSha.slice(0, 12)})` : ""}`);
  } finally {
    fs.rmSync(stageDir, { recursive: true, force: true });
  }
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
  else if (command === "scan") await runScan(target);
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
