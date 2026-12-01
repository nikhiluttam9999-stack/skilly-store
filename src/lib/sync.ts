import { mergeSyncedListings } from "./db";
import { scanSecurityContent } from "./github";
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
  stargazers_count: number;
  topics?: string[];
  owner?: { login?: string };
  license?: { spdx_id?: string };
}

async function searchGitHubRepos(
  query: string,
  sort: "updated" | "stars",
  itemType: ItemType,
  compatibleAgents: AgentTarget[]
): Promise<Listing[]> {
  const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(
    query
  )}&sort=${sort}&order=desc&per_page=50`;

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
  const results: Listing[] = [];

  for (const r of data.items || []) {
    if (!r.description || r.description.length < 20) continue;
    if ((r.stargazers_count || 0) < 5) continue;

    const desc = cleanDescription(r.description);
    if (desc.length < 20) continue;

    const owner = r.owner?.login || r.full_name.split("/")[0] || "community";
    const slug = toSlug(r.full_name.replace("/", "-"));
    const displayName = r.name
      .replace(/[-_]+/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase())
      .slice(0, 72);
    const category = normalizeCategory(
      `${(r.topics || []).join(" ")} ${desc}`,
      itemType
    );
    const scan = scanSecurityContent(desc);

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
      license: r.license?.spdx_id || "Open Source",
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
      readmeMarkdown: `# ${displayName}\n\n${desc}\n\n## Details\n- **Category:** ${category}\n- **Format:** ${itemType.toUpperCase()}\n- **Publisher:** @${owner}\n- **Compatible Tools:** ${compatibleAgents.join(", ")}`,
      installCommands: {
        Antigravity: `npx skilly-store install ${slug} --agent antigravity`,
        "Claude Code": `npx skilly-store install ${slug} --agent claude-code`,
        Cursor: `npx skilly-store install ${slug} --agent cursor`,
      },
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
