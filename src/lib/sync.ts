import { mergeSyncedListings } from "./db";
import { buildVerifiedInstallCommandsMap } from "./install-commands";
import { scanExtensionContent } from "./security-scanner";
import { isListingBlockedPersistent } from "./store-redis-ext";
import { AgentTarget, ItemType, Listing, SyncMeta } from "./types";

function normalizeCategory(rawText: string, itemType: ItemType): string {
  const h = (rawText || "").toLowerCase();
  if (/database|sql|postgres|redis|mongo|vector|qdrant|milvus|supabase/.test(h))
    return "Databases & SQL";
  if (/browser|scraping|crawl|playwright|puppeteer|web/.test(h))
    return "Browser & Web Automation";
  if (/cloud|aws|azure|gcp|kubernetes|docker|infra|devops|hosting|deploy/.test(h))
    return "Cloud & Infrastructure";
  if (/security|auth|crypto|compliance|secret|guard/.test(h))
    return "Security & Compliance";
  if (/search|research|science|bio|medicine|knowledge|rag|memory/.test(h))
    return "Search & Research";
  if (/data|analytics|visual|bi|chart|excel|pdf|doc/.test(h))
    return "Data & Analytics";
  if (/design|ui|ux|3d|video|media|art|game|graphics|css|styling|frontend/.test(h))
    return "Design, Video & 3D";
  if (/marketing|seo|growth|social|writing|prose|content/.test(h))
    return "Marketing & Growth";
  if (/finance|crypto|payment|commerce|trading|legal|agreements/.test(h))
    return "Finance & Commerce";
  if (/test|qa|debug|eval/.test(h)) return "Testing & QA";
  if (/communication|slack|discord|email|notion|obsidian|productivity|voice|remote/.test(h))
    return "Communication & Productivity";
  if (/cursor|rule|framework|backend|mobile|language|build tool|state management/.test(h))
    return "Coding Rules & Artifacts";
  if (/workflow|orchestration|sdlc|dynamic|automation/.test(h))
    return "Workflows & Automation";
  if (/code|git|developer|command line|ide|cli|api|rust|python|java|typescript/.test(h))
    return "Engineering & DevOps";
  if (itemType === "artifact") return "Coding Rules & Artifacts";
  return "AI & Agents";
}

function cleanDescription(raw: string): string {
  return (raw || "")
    .replace(/<[^>]+>/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F\u200D]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

function toSlug(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

interface GitHubRepoItem {
  full_name: string;
  name: string;
  description: string | null;
  html_url: string;
  default_branch?: string;
  stargazers_count: number;
  topics?: string[];
  owner?: { login?: string };
  license?: { spdx_id?: string };
}

async function rawExists(
  owner: string,
  repo: string,
  branch: string,
  filePath: string
): Promise<boolean> {
  try {
    const res = await fetch(
      `https://raw.githubusercontent.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${encodeURIComponent(branch)}/${filePath}`,
      { method: "HEAD", cache: "no-store", signal: AbortSignal.timeout(3500) }
    );
    return res.ok;
  } catch {
    return false;
  }
}

async function fetchRawOptional(
  owner: string,
  repo: string,
  branch: string,
  filePath: string
): Promise<string | null> {
  try {
    const res = await fetch(
      `https://raw.githubusercontent.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${encodeURIComponent(branch)}/${filePath}`,
      { cache: "no-store", signal: AbortSignal.timeout(3500) }
    );
    if (!res.ok) return null;
    const text = await res.text();
    return text.slice(0, 24000);
  } catch {
    return null;
  }
}

async function inspectExtensionRepo(
  r: GitHubRepoItem,
  itemType: ItemType
): Promise<{ valid: boolean; readmeMarkdown?: string; scannedFiles: Array<{ path: string; content: string }> }> {
  const [owner, repo] = r.full_name.split("/");
  if (!owner || !repo) return { valid: false, scannedFiles: [] };
  const branch = r.default_branch || "main";
  const text = `${r.name} ${r.description || ""} ${(r.topics || []).join(" ")}`.toLowerCase();

  const looksLikeExtensionText =
    itemType === "mcp"
      ? /\bmcp\b|model context protocol|mcp server/.test(text)
      : itemType === "plugin"
        ? /claude-code|plugin|hook|skills|agent/.test(text)
        : /skill|skills|cursorrules|agent/.test(text);

  const probeFiles =
    itemType === "mcp"
      ? ["mcp.json", ".mcp.json", "package.json", "pyproject.toml"]
      : itemType === "plugin"
        ? ["plugin.json", ".claude-plugin/plugin.json", ".claude-plugin/marketplace.json", "SKILL.md"]
        : itemType === "artifact"
          ? [".cursorrules", ".cursor/rules", "SKILL.md"]
          : ["SKILL.md", ".claude-plugin/marketplace.json", "skills/README.md", "package.json"];

  const checks = await Promise.all(
    probeFiles.map((f) => rawExists(owner, repo, branch, f))
  );
  const valid = Boolean(checks.some(Boolean) && (looksLikeExtensionText || checks[0] || checks[1]));
  if (!valid) return { valid: false, scannedFiles: [] };

  const docTarget = itemType === "skill" ? "SKILL.md" : "README.md";
  const [primaryDoc, fallbackReadme, pkgJson] = await Promise.all([
    fetchRawOptional(owner, repo, branch, docTarget),
    docTarget !== "README.md" ? fetchRawOptional(owner, repo, branch, "README.md") : Promise.resolve(null),
    fetchRawOptional(owner, repo, branch, "package.json"),
  ]);
  const scannedFiles: Array<{ path: string; content: string }> = [];
  if (primaryDoc) scannedFiles.push({ path: docTarget, content: primaryDoc });
  if (fallbackReadme) scannedFiles.push({ path: "README.md", content: fallbackReadme });
  if (pkgJson) scannedFiles.push({ path: "package.json", content: pkgJson });

  return {
    valid: true,
    readmeMarkdown: primaryDoc || fallbackReadme || undefined,
    scannedFiles,
  };
}

async function searchGitHubRepos(
  query: string,
  sort: "updated" | "stars",
  itemType: ItemType,
  compatibleAgents: AgentTarget[]
): Promise<Listing[]> {
  const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(
    query
  )}&sort=${sort}&order=desc&per_page=30`;

  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "SkillyStore-AutoSync/1.0",
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  const res = await fetch(url, {
    headers,
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return [];

  const data = (await res.json()) as { items?: GitHubRepoItem[] };
  const now = new Date().toISOString();
  const candidates = (data.items || []).filter(
    (r) => r.description && r.description.length >= 20 && (r.stargazers_count || 0) >= 5
  );

  const inspected = await Promise.all(
    candidates.map((r) => inspectExtensionRepo(r, itemType))
  );

  const results: Listing[] = [];
  for (let i = 0; i < candidates.length; i++) {
    const repoCheck = inspected[i];
    if (!repoCheck.valid) continue;
    const r = candidates[i];

    const desc = cleanDescription(r.description || "");
    if (desc.length < 20) continue;

    const owner = r.owner?.login || r.full_name.split("/")[0] || "community";
    const slug = toSlug(r.full_name.replace("/", "-"));
    if (await isListingBlockedPersistent(slug, r.html_url)) continue;

    const displayName = r.name
      .replace(/[-_]+/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase())
      .slice(0, 72);
    const category = normalizeCategory(
      `${(r.topics || []).join(" ")} ${desc}`,
      itemType
    );
    const scan = scanExtensionContent({
      files: repoCheck.scannedFiles,
      metadataText: desc,
      auditDepth:
        repoCheck.scannedFiles.length >= 2
          ? "deep-scan"
          : repoCheck.scannedFiles.length === 1
            ? "manifest-scan"
            : "metadata-only",
    });

    const spdx =
      r.license?.spdx_id && r.license.spdx_id !== "NOASSERTION"
        ? r.license.spdx_id
        : "Unspecified — Check Repository";

    results.push({
      id: `lst-cat-${slug}`,
      slug,
      name: displayName,
      tagline: desc.slice(0, 140),
      description: desc.slice(0, 500),
      itemType,
      category,
      tags: (r.topics && r.topics.length > 0 ? r.topics : [itemType, "open-source"]).slice(0, 5),
      authorName: owner,
      authorHandle: owner,
      githubUrl: r.html_url,
      githubStars: r.stargazers_count || 0,
      license: spdx,
      compatibleAgents,
      pricingModel: "free",
      priceUsd: 0,
      trustScore: scan.trustScore,
      trustGrade: scan.trustGrade,
      securityFlags: scan.securityFlags,
      installCount: 0,
      ratingAvg: 5.0,
      ratingCount: 0,
      isFeatured: false,
      isVerified: (r.stargazers_count || 0) >= 500,
      readmeMarkdown:
        repoCheck.readmeMarkdown ||
        `# ${displayName}\n\n${desc}\n\n## Details\n- **Category:** ${category}\n- **Format:** ${itemType.toUpperCase()}\n- **Publisher:** @${owner}\n- **Compatible Tools:** ${compatibleAgents.join(", ")}`,
      installCommands: buildVerifiedInstallCommandsMap({
        slug,
        itemType,
        githubUrl: r.html_url,
        compatibleAgents,
      }),
      createdAt: now,
      updatedAt: now,
    });
  }

  return results;
}

export async function runCatalogAutoSync(sourceLabel = "manual-admin"): Promise<{
  addedCount: number;
  scannedCount: number;
  totalCount: number;
  syncMeta: SyncMeta;
}> {
  const batches = await Promise.all([
    searchGitHubRepos("topic:mcp-server", "updated", "mcp", [
      "Antigravity",
      "Claude Code",
      "Cursor",
      "Windsurf",
      "Gemini CLI",
    ]),
    searchGitHubRepos("topic:agent-skills", "updated", "skill", [
      "Antigravity",
      "Claude Code",
      "Cursor",
      "Codex",
    ]),
    searchGitHubRepos("topic:claude-skills", "updated", "skill", [
      "Antigravity",
      "Claude Code",
      "Cursor",
    ]),
    searchGitHubRepos("topic:claude-code plugin OR hook", "updated", "plugin", [
      "Claude Code",
      "Antigravity",
      "Cursor",
    ]),
    searchGitHubRepos("topic:cursorrules", "updated", "artifact", [
      "Cursor",
      "Antigravity",
      "Windsurf",
    ]),
  ]);

  const incoming = batches.flat();
  const meta: SyncMeta = {
    lastSyncedAt: new Date().toISOString(),
    lastSyncAdded: 0,
    lastSyncScanned: incoming.length,
    lastSyncSource: sourceLabel,
  };

  const merged = mergeSyncedListings(incoming, meta);
  return {
    addedCount: merged.addedCount,
    scannedCount: incoming.length,
    totalCount: merged.totalCount,
    syncMeta: merged.syncMeta,
  };
}
