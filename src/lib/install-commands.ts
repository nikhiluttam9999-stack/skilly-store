import { ItemType } from "./types";

export interface ParsedGitHubLocation {
  owner: string;
  repo: string;
  branch?: string;
  subPath?: string;
  kind: "repo" | "tree" | "blob";
}

export function parseGitHubLocation(githubUrl?: string): ParsedGitHubLocation | null {
  if (!githubUrl) return null;
  const cleanUrl = githubUrl.trim().split(/[?#]/)[0];

  const blobMatch = cleanUrl.match(
    /^https?:\/\/(?:www\.)?github\.com\/([^/]+)\/([^/]+)\/blob\/([^/]+)\/(.+)$/i
  );
  if (blobMatch) {
    return {
      owner: blobMatch[1],
      repo: blobMatch[2].replace(/\.git$/i, ""),
      branch: blobMatch[3],
      subPath: blobMatch[4],
      kind: "blob",
    };
  }

  const treeMatch = cleanUrl.match(
    /^https?:\/\/(?:www\.)?github\.com\/([^/]+)\/([^/]+)\/tree\/([^/]+)(?:\/(.*))?$/i
  );
  if (treeMatch) {
    return {
      owner: treeMatch[1],
      repo: treeMatch[2].replace(/\.git$/i, ""),
      branch: treeMatch[3],
      subPath: (treeMatch[4] || "").replace(/\/+$/, "") || undefined,
      kind: "tree",
    };
  }

  const repoMatch = cleanUrl.match(
    /^https?:\/\/(?:www\.)?github\.com\/([^/]+)\/([^/]+?)(?:\.git|\/.*)?$/i
  );
  if (repoMatch) {
    return {
      owner: repoMatch[1],
      repo: repoMatch[2].replace(/\.git$/i, ""),
      kind: "repo",
    };
  }

  return null;
}

function sanitizeFolderName(raw: string, fallback = "extension"): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || fallback;
}

function isSyntheticPlaceholderCommand(cmd?: string): boolean {
  if (!cmd) return true;
  const trimmed = cmd.trim();
  if (!trimmed) return true;
  return /\bskilly-store\b/i.test(trimmed);
}

export function buildVerifiedInstallCommand(opts: {
  agent: string;
  slug: string;
  itemType: ItemType;
  githubUrl?: string;
  existingCommands?: Record<string, string>;
}): string {
  const { agent, slug, itemType, githubUrl, existingCommands } = opts;

  const existing = existingCommands?.[agent];
  if (existing && !isSyntheticPlaceholderCommand(existing)) {
    return existing;
  }

  const parsed = parseGitHubLocation(githubUrl);
  if (!parsed) {
    return `curl -fsSL "https://skilly-store.vercel.app/api/items/${encodeURIComponent(slug)}/download" -o "${sanitizeFolderName(slug)}.md"`;
  }

  const { owner, repo, branch = "main", subPath, kind } = parsed;
  const repoSlug = sanitizeFolderName(repo, slug);
  const agentLower = agent.toLowerCase();

  if (kind === "blob" && subPath) {
    const rawUrl = `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${subPath}`;
    const segments = subPath.split("/").filter(Boolean);
    const fileName = segments[segments.length - 1] || `${repoSlug}.md`;
    const parentFolder = segments.length >= 2 ? sanitizeFolderName(segments[segments.length - 2], repoSlug) : repoSlug;

    if (itemType === "skill") {
      if (agentLower.includes("antigravity")) {
        return `mkdir -p ~/.gemini/config/skills/${parentFolder} && curl -fsSL "${rawUrl}" -o ~/.gemini/config/skills/${parentFolder}/SKILL.md`;
      }
      if (agentLower.includes("claude")) {
        return `npx skills add ${owner}/${repo} --agent claude-code`;
      }
      if (agentLower.includes("cursor")) {
        return `npx skills add ${owner}/${repo} --agent cursor`;
      }
      if (agentLower.includes("gemini")) {
        return `npx skills add ${owner}/${repo} --agent gemini-cli`;
      }
      if (agentLower.includes("codex")) {
        return `npx skills add ${owner}/${repo} --agent codex`;
      }
      return `curl -fsSL "${rawUrl}" -o "${fileName}"`;
    }

    if (agentLower.includes("cursor")) {
      return `mkdir -p .cursor/rules && curl -fsSL "${rawUrl}" -o ".cursor/rules/${fileName}"`;
    }
    if (agentLower.includes("antigravity")) {
      return `mkdir -p .gemini/rules && curl -fsSL "${rawUrl}" -o ".gemini/rules/${fileName}"`;
    }
    if (agentLower.includes("windsurf")) {
      return `mkdir -p .windsurf/rules && curl -fsSL "${rawUrl}" -o ".windsurf/rules/${fileName}"`;
    }
    if (agentLower.includes("claude")) {
      return `mkdir -p .claude/rules && curl -fsSL "${rawUrl}" -o ".claude/rules/${fileName}"`;
    }
    return `curl -fsSL "${rawUrl}" -o "${fileName}"`;
  }

  const cloneUrl = `https://github.com/${owner}/${repo}.git`;

  if (itemType === "mcp") {
    if (agentLower.includes("claude")) {
      return `git clone --depth 1 ${cloneUrl} ~/.mcp-servers/${repoSlug}`;
    }
    return `git clone --depth 1 ${cloneUrl} ~/.mcp-servers/${repoSlug}`;
  }

  if (itemType === "plugin") {
    if (agentLower.includes("antigravity")) {
      return `git clone --depth 1 ${cloneUrl} ~/.gemini/config/skills/${repoSlug}`;
    }
    if (agentLower.includes("claude")) {
      return `git clone --depth 1 ${cloneUrl} ~/.claude/plugins/${repoSlug}`;
    }
    if (agentLower.includes("cursor")) {
      return `git clone --depth 1 ${cloneUrl} .cursor/plugins/${repoSlug}`;
    }
    return `git clone --depth 1 ${cloneUrl} ${repoSlug}`;
  }

  if (itemType === "artifact") {
    if (agentLower.includes("cursor")) {
      return `git clone --depth 1 ${cloneUrl} .cursor/rules/${repoSlug}`;
    }
    if (agentLower.includes("antigravity")) {
      return `git clone --depth 1 ${cloneUrl} ~/.gemini/config/skills/${repoSlug}`;
    }
    if (agentLower.includes("windsurf")) {
      return `git clone --depth 1 ${cloneUrl} .windsurf/rules/${repoSlug}`;
    }
    if (agentLower.includes("claude")) {
      return `git clone --depth 1 ${cloneUrl} .claude/rules/${repoSlug}`;
    }
    return `git clone --depth 1 ${cloneUrl} ${repoSlug}`;
  }

  // Default: itemType === "skill"
  if (agentLower.includes("antigravity")) {
    return `git clone --depth 1 ${cloneUrl} ~/.gemini/config/skills/${repoSlug}`;
  }
  if (agentLower.includes("claude")) {
    return `npx skills add ${owner}/${repo} --agent claude-code`;
  }
  if (agentLower.includes("cursor")) {
    return `npx skills add ${owner}/${repo} --agent cursor`;
  }
  if (agentLower.includes("gemini")) {
    return `npx skills add ${owner}/${repo} --agent gemini-cli`;
  }
  if (agentLower.includes("codex")) {
    return `npx skills add ${owner}/${repo} --agent codex`;
  }
  if (agentLower.includes("windsurf")) {
    return `npx skills add ${owner}/${repo} --agent windsurf`;
  }
  return `git clone --depth 1 ${cloneUrl} ~/.gemini/config/skills/${repoSlug}`;
}

export function buildVerifiedInstallCommandsMap(opts: {
  slug: string;
  itemType: ItemType;
  githubUrl?: string;
  compatibleAgents?: string[];
  existingCommands?: Record<string, string>;
}): Record<string, string> {
  const agents =
    opts.compatibleAgents && opts.compatibleAgents.length > 0
      ? opts.compatibleAgents
      : ["Antigravity", "Claude Code", "Cursor"];

  const out: Record<string, string> = {};
  for (const agent of agents) {
    out[agent] = buildVerifiedInstallCommand({
      agent,
      slug: opts.slug,
      itemType: opts.itemType,
      githubUrl: opts.githubUrl,
      existingCommands: opts.existingCommands,
    });
  }
  return out;
}

export function extractRealNpxPackage(
  existingCommands?: Record<string, string>
): string | null {
  if (!existingCommands) return null;
  for (const cmd of Object.values(existingCommands)) {
    if (!cmd || isSyntheticPlaceholderCommand(cmd)) continue;
    const match = cmd.match(/\bnpx\s+(?:-y\s+)?([@a-zA-Z0-9._/-]+)/);
    if (match?.[1] && match[1] !== "skills") {
      return match[1];
    }
  }
  return null;
}
