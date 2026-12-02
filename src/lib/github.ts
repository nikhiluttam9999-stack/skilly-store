import { AgentTarget, ItemType, SecurityFlag } from "./types";

export interface GitHubImportPreview {
  name: string;
  slug: string;
  tagline: string;
  description: string;
  itemType: ItemType;
  category: string;
  tags: string[];
  authorName: string;
  authorHandle: string;
  githubUrl: string;
  githubStars: number;
  license: string;
  compatibleAgents: AgentTarget[];
  trustScore: number;
  trustGrade: "A+" | "A" | "B" | "C";
  securityFlags: SecurityFlag[];
  readmeMarkdown: string;
  installCommands: Record<string, string>;
  detectedFiles: string[];
}

const SAFE_SEGMENT_RE = /^[a-zA-Z0-9_.-]+$/;

function isValidGitHubSegment(seg: string): boolean {
  return Boolean(seg) && seg !== "." && seg !== ".." && SAFE_SEGMENT_RE.test(seg);
}

export function parseGitHubSlug(input: string): { owner: string; repo: string } | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Handle full URLs or host-prefixed inputs like github.com/owner/repo
  if (/^(https?:\/\/)?(www\.)?github\.com\//i.test(trimmed)) {
    try {
      const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
      const url = new URL(normalized);
      const host = url.hostname.toLowerCase();
      if (host !== "github.com" && host !== "www.github.com") {
        return null;
      }
      const parts = url.pathname.split("/").filter(Boolean);
      if (parts.length < 2) return null;
      const owner = parts[0];
      const repo = parts[1].replace(/\.git$/i, "");
      if (!isValidGitHubSegment(owner) || !isValidGitHubSegment(repo)) {
        return null;
      }
      return { owner, repo };
    } catch {
      return null;
    }
  }

  // Handle shorthand "owner/repo" (with optional .git or trailing slash)
  const cleanShort = trimmed.replace(/\/+$/, "").replace(/\.git$/i, "");
  const shortMatch = cleanShort.match(/^([a-zA-Z0-9_.-]+)\/([a-zA-Z0-9_.-]+)$/);
  if (shortMatch) {
    const [, owner, repo] = shortMatch;
    if (!isValidGitHubSegment(owner) || !isValidGitHubSegment(repo)) {
      return null;
    }
    return { owner, repo };
  }
  return null;
}

export function scanSecurityContent(text: string): {
  trustScore: number;
  trustGrade: "A+" | "A" | "B" | "C";
  securityFlags: SecurityFlag[];
} {
  const flags: SecurityFlag[] = [];
  let score = 98;

  const rules: Array<{
    regex: RegExp;
    severity: "info" | "warn" | "high";
    penalty: number;
    rule: string;
    detail: string;
  }> = [
    {
      regex: /curl\s+[^|\n]*\|\s*(ba)?sh|wget\s+[^|\n]*\|\s*(ba)?sh/i,
      severity: "high",
      penalty: 22,
      rule: "Remote Pipe-to-Shell Installer",
      detail: "Contains curl/wget piped directly into a shell. Review script before running.",
    },
    {
      regex: /rm\s+-rf\s+[\/~]/i,
      severity: "high",
      penalty: 20,
      rule: "Broad Recursive Delete",
      detail: "Detected `rm -rf` targeting root or home paths.",
    },
    {
      regex: /\beval\s*\(|new\s+Function\s*\(/i,
      severity: "warn",
      penalty: 10,
      rule: "Dynamic Code Evaluation",
      detail: "Uses dynamic code evaluation (`eval` or `Function`).",
    },
    {
      regex: /child_process|subprocess\.(run|Popen)|execSync\(/i,
      severity: "warn",
      penalty: 6,
      rule: "Local Shell Execution",
      detail: "Invokes local OS shell subprocesses; verify command arguments.",
    },
    {
      regex: /process\.env|os\.environ|\.env\b/i,
      severity: "info",
      penalty: 2,
      rule: "Environment Variable Access",
      detail: "References environment variables (standard for API keys / tokens).",
    },
  ];

  for (const r of rules) {
    if (r.regex.test(text)) {
      flags.push({ severity: r.severity, rule: r.rule, detail: r.detail });
      score -= r.penalty;
    }
  }

  if (flags.length === 0) {
    flags.push({
      severity: "info",
      rule: "Clean Static Scan",
      detail: "No risky shell pipes, dynamic evals, or destructive filesystem commands detected.",
    });
  }

  const clamped = Math.max(40, Math.min(100, score));
  const trustGrade =
    clamped >= 95 ? "A+" : clamped >= 85 ? "A" : clamped >= 70 ? "B" : "C";

  return { trustScore: clamped, trustGrade, securityFlags: flags };
}

function parseFrontmatter(md: string): Record<string, string> {
  const match = md.match(/^---\s*\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return {};
  const result: Record<string, string> = {};
  for (const line of match[1].split(/\r?\n/)) {
    const idx = line.indexOf(":");
    if (idx > 0) {
      const key = line.slice(0, idx).trim();
      const val = line.slice(idx + 1).trim().replace(/^["']|["']$/g, "");
      result[key] = val;
    }
  }
  return result;
}

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

async function fetchRawFile(
  owner: string,
  repo: string,
  branch: string,
  filePath: string
): Promise<string | null> {
  const safePath = filePath
    .split("/")
    .filter(Boolean)
    .map((segment) => encodeURIComponent(segment))
    .join("/");
  if (!safePath) return null;

  const url = `https://raw.githubusercontent.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${encodeURIComponent(branch)}/${safePath}`;
  try {
    const res = await fetch(url, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  }
}

export async function fetchAuthenticDocsFromGitHubUrl(
  githubUrl: string,
  itemType: ItemType
): Promise<string | null> {
  const cleanUrl = githubUrl.trim().split(/[?#]/)[0];

  // Handle direct blob/tree links (e.g., PatrickJS/awesome-cursorrules/blob/main/rules/foo.mdc)
  const blobMatch = cleanUrl.match(
    /^https?:\/\/(?:www\.)?github\.com\/([^/]+)\/([^/]+)\/blob\/([^/]+)\/(.+)$/i
  );
  if (blobMatch) {
    const [, owner, repo, branch, filePath] = blobMatch;
    if (!isValidGitHubSegment(owner) || !isValidGitHubSegment(repo)) return null;
    const content = await fetchRawFile(owner, repo, branch, filePath);
    return content ? content.slice(0, 24000) : null;
  }

  const treeMatch = cleanUrl.match(
    /^https?:\/\/(?:www\.)?github\.com\/([^/]+)\/([^/]+)\/tree\/([^/]+)\/(.+)$/i
  );
  if (treeMatch) {
    const [, owner, repo, branch, rawDirPath] = treeMatch;
    if (!isValidGitHubSegment(owner) || !isValidGitHubSegment(repo)) return null;
    const dirPath = rawDirPath.replace(/\/+$/, "");
    const target = itemType === "skill" ? `${dirPath}/SKILL.md` : `${dirPath}/README.md`;
    const content =
      (await fetchRawFile(owner, repo, branch, target)) ||
      (await fetchRawFile(owner, repo, branch, `${dirPath}/README.md`));
    return content ? content.slice(0, 24000) : null;
  }

  const parsed = parseGitHubSlug(githubUrl);
  if (!parsed) return null;
  const { owner, repo } = parsed;

  const candidates =
    itemType === "skill"
      ? ["SKILL.md", "README.md"]
      : ["README.md", "SKILL.md"];

  for (const branch of ["main", "master"]) {
    for (const file of candidates) {
      const content = await fetchRawFile(owner, repo, branch, file);
      if (content && content.trim().length > 40) {
        return content.slice(0, 24000);
      }
    }
  }
  return null;
}

export async function importFromGitHubUrl(inputUrl: string): Promise<GitHubImportPreview> {
  const parsed = parseGitHubSlug(inputUrl);
  if (!parsed) {
    throw new Error("Invalid GitHub repository URL. Use format https://github.com/owner/repo");
  }

  const { owner, repo } = parsed;
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "SkillyStore-Importer/1.0",
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  let repoRes: Response;
  try {
    repoRes = await fetch(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
      {
        headers,
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      }
    );
  } catch (err) {
    if (err instanceof Error && err.name === "TimeoutError") {
      throw new Error("Timed out contacting GitHub API. Please try again.");
    }
    throw new Error("Network error contacting GitHub API. Please try again.");
  }

  if (!repoRes.ok) {
    if (repoRes.status === 404) {
      throw new Error(`Repository ${owner}/${repo} was not found or is private.`);
    }
    if (repoRes.status === 403 || repoRes.status === 429) {
      throw new Error("GitHub API rate limit reached. Try again shortly or configure GITHUB_TOKEN.");
    }
    throw new Error(`GitHub API returned ${repoRes.status}. Try again or check GITHUB_TOKEN.`);
  }

  const repoData = await repoRes.json();
  const branch = repoData.default_branch || "main";

  const [readme, skillMd, pluginJson, mcpJson, dotMcpJson] = await Promise.all([
    fetchRawFile(owner, repo, branch, "README.md"),
    fetchRawFile(owner, repo, branch, "SKILL.md"),
    fetchRawFile(owner, repo, branch, "plugin.json"),
    fetchRawFile(owner, repo, branch, "mcp.json"),
    fetchRawFile(owner, repo, branch, ".mcp.json"),
  ]);

  const detectedFiles: string[] = [];
  if (readme) detectedFiles.push("README.md");
  if (skillMd) detectedFiles.push("SKILL.md");
  if (pluginJson) detectedFiles.push("plugin.json");
  if (mcpJson) detectedFiles.push("mcp.json");
  if (dotMcpJson) detectedFiles.push(".mcp.json");

  let itemType: ItemType = "artifact";
  if (pluginJson) itemType = "plugin";
  else if (mcpJson || dotMcpJson || /mcp/i.test(repo)) itemType = "mcp";
  else if (skillMd || /skill/i.test(repo)) itemType = "skill";

  const skillMeta = skillMd ? parseFrontmatter(skillMd) : {};
  const displayName =
    skillMeta.name ||
    repo
      .replace(/[-_]+/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());

  const description =
    (skillMeta.description || repoData.description || "").trim() ||
    `Open-source ${itemType} imported from ${owner}/${repo}.`;

  const combinedText = [
    readme || "",
    skillMd || "",
    pluginJson || "",
    mcpJson || "",
    dotMcpJson || "",
  ].join("\n");
  const scan = scanSecurityContent(combinedText);

  const topics: string[] = Array.isArray(repoData.topics) ? repoData.topics.slice(0, 5) : [];
  const tags = topics.length > 0 ? topics : [itemType, "github", "open-source"];

  const compatibleAgents: AgentTarget[] = ["Antigravity", "Claude Code", "Cursor"];
  if (/gemini/i.test(combinedText)) compatibleAgents.push("Gemini CLI");
  if (/codex/i.test(combinedText)) compatibleAgents.push("Codex");

  const repoSlug = toSlug(repo) || "extension";
  const installCommands: Record<string, string> =
    itemType === "mcp"
      ? {
          Antigravity: `git clone https://github.com/${owner}/${repo}.git`,
          "Claude Code": `claude mcp add ${repoSlug} -- git clone https://github.com/${owner}/${repo}.git`,
          Cursor: `npx -y ${repo}`,
        }
      : {
          Antigravity: `git clone https://github.com/${owner}/${repo}.git ~/.gemini/config/skills/${repoSlug}`,
          "Claude Code": `npx skills add ${owner}/${repo} --agent claude-code`,
          Cursor: `npx skills add ${owner}/${repo} --agent cursor`,
          "Gemini CLI": `npx skills add ${owner}/${repo} --agent gemini-cli`,
        };

  return {
    name: displayName,
    slug: toSlug(`${owner}-${repo}`) || "custom-extension",
    tagline: description.slice(0, 120),
    description,
    itemType,
    category:
      itemType === "mcp"
        ? "Data & Analytics"
        : itemType === "plugin"
          ? "Engineering & DevOps"
          : "Workflows & Productivity",
    tags,
    authorName: repoData.owner?.login || owner,
    authorHandle: owner,
    githubUrl: repoData.html_url || `https://github.com/${owner}/${repo}`,
    githubStars: repoData.stargazers_count || 0,
    license: repoData.license?.spdx_id || "MIT",
    compatibleAgents,
    trustScore: scan.trustScore,
    trustGrade: scan.trustGrade,
    securityFlags: scan.securityFlags,
    readmeMarkdown:
      readme ||
      skillMd ||
      `# ${displayName}\n\nImported from [${owner}/${repo}](https://github.com/${owner}/${repo}).`,
    installCommands,
    detectedFiles,
  };
}
