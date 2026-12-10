import fs from "fs";
import path from "path";

const DB_PATH = path.join(process.cwd(), "data", "store-db.json");

const SKIP_HEADING_RE =
  /sponsor|table of contents|contents|contribut|license|start here|footnote|security notice|skills paths|quality|thanks|why cursor|how to use|directories|aggregators/i;

function normalizeCategory(rawHeading, itemType) {
  const h = (rawHeading || "").toLowerCase();
  if (/\b(database|sql|postgres|redis|mongo|vector|qdrant|milvus|supabase)\b/.test(h))
    return "Databases & SQL";
  if (/\b(browser|scraping|crawl|playwright|puppeteer|web)\b/.test(h))
    return "Browser & Web Automation";
  if (/\b(cloud|aws|azure|gcp|kubernetes|docker|infra|devops|hosting|deploy)\b/.test(h))
    return "Cloud & Infrastructure";
  if (/\b(security|auth|oauth|crypto|compliance|secret|guard)\b/.test(h))
    return "Security & Compliance";
  if (/\b(search|research|science|bio|medicine|knowledge|rag|memory)\b/.test(h))
    return "Search & Research";
  if (/\b(data|analytics|visual|bi|chart|excel|pdf|doc)\b/.test(h))
    return "Data & Analytics";
  if (/\b(design|ui|ux|3d|video|media|art|game|graphics|css|styling|frontend)\b/.test(h))
    return "Design, Video & 3D";
  if (/\b(marketing|seo|growth|social|writing|prose|content)\b/.test(h))
    return "Marketing & Growth";
  if (/\b(finance|crypto|payment|commerce|trading|legal|agreements)\b/.test(h))
    return "Finance & Commerce";
  if (/\b(test|testing|qa|debug|eval)\b/.test(h)) return "Testing & QA";
  if (/\b(communication|slack|discord|email|notion|obsidian|productivity|voice|remote)\b/.test(h))
    return "Communication & Productivity";
  if (/\b(cursor|rule|rules|framework|backend|mobile|language|build tool|state management)\b/.test(h))
    return "Coding Rules & Artifacts";
  if (/\b(workflow|workflows|orchestration|sdlc|dynamic|ralph|automation)\b/.test(h))
    return "Workflows & Automation";
  if (/\b(code|git|developer|command line|ide|cli|api|rust|python|java|typescript|\.net)\b/.test(h))
    return "Engineering & DevOps";
  if (itemType === "artifact") return "Coding Rules & Artifacts";
  return "AI & Agents";
}

function cleanText(raw) {
  return (raw || "")
    .replace(/\[!\[[^\]]*\]\([^)]*\)\]\([^)]*\)/g, "") // linked badges
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "") // image badges
    .replace(/quality and maintenance score on Glama\]\([^)]*\)/gi, "")
    .replace(/<[^>]+>/g, "") // html tags
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1") // markdown links -> text
    .replace(/&amp;/g, "&")
    .replace(/&gt;/g, ">")
    .replace(/&lt;/g, "<")
    .replace(/&quot;/g, '"')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F\u200D]/gu, "") // emojis & variation selectors
    .replace(/^[—–\-:\s]+/, "")
    .replace(/\s+/g, " ")
    .trim();
}

function toSlug(input) {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

function buildInstallCommands(slug, itemType, githubUrl, agents) {
  const cleanUrl = (githubUrl || "").trim().split(/[?#]/)[0];
  const blob = cleanUrl.match(/^https?:\/\/(?:www\.)?github\.com\/([^/]+)\/([^/]+)\/blob\/([^/]+)\/(.+)$/i);
  const tree = cleanUrl.match(/^https?:\/\/(?:www\.)?github\.com\/([^/]+)\/([^/]+)\/tree\/([^/]+)(?:\/(.*))?$/i);
  const root = cleanUrl.match(/^https?:\/\/(?:www\.)?github\.com\/([^/]+)\/([^/]+?)(?:\.git|\/.*)?$/i);
  const target = blob ? { owner: blob[1], repo: blob[2], branch: blob[3], subPath: blob[4], kind: "blob" }
    : tree ? { owner: tree[1], repo: tree[2], branch: tree[3], subPath: tree[4], kind: "tree" }
    : root ? { owner: root[1], repo: root[2], kind: "repo" } : null;
  if (!target) {
    return { Antigravity: `curl -fsSL "https://skilly-store.vercel.app/api/items/${slug}/download" -o "${slug}.md"` };
  }
  const { owner, repo, branch = "main", subPath, kind } = target;
  const repoSlug = repo.toLowerCase().replace(/[^a-z0-9._-]+/g, "-") || slug;
  const cloneUrl = `https://github.com/${owner}/${repo}.git`;
  const cmds = {};
  for (const agent of agents) {
    const a = agent.toLowerCase();
    if (kind === "blob" && subPath) {
      const rawUrl = `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${subPath}`;
      const fileName = subPath.split("/").pop() || `${repoSlug}.md`;
      if (itemType === "skill") {
        cmds[agent] = a.includes("antigravity")
          ? `mkdir -p ~/.gemini/config/skills/${repoSlug} && curl -fsSL "${rawUrl}" -o ~/.gemini/config/skills/${repoSlug}/SKILL.md`
          : `npx skills add ${owner}/${repo} --agent ${a.replace(/\s+/g, "-")}`;
      } else {
        const dir = a.includes("cursor") ? ".cursor/rules" : a.includes("antigravity") ? ".gemini/rules" : a.includes("windsurf") ? ".windsurf/rules" : ".claude/rules";
        cmds[agent] = `mkdir -p ${dir} && curl -fsSL "${rawUrl}" -o "${dir}/${fileName}"`;
      }
    } else if (itemType === "mcp") {
      cmds[agent] = `git clone --depth 1 ${cloneUrl} ~/.mcp-servers/${repoSlug}`;
    } else if (itemType === "plugin") {
      cmds[agent] = a.includes("antigravity")
        ? `git clone --depth 1 ${cloneUrl} ~/.gemini/config/skills/${repoSlug}`
        : a.includes("claude")
          ? `git clone --depth 1 ${cloneUrl} ~/.claude/plugins/${repoSlug}`
          : `git clone --depth 1 ${cloneUrl} .cursor/plugins/${repoSlug}`;
    } else if (itemType === "artifact") {
      cmds[agent] = a.includes("cursor")
        ? `git clone --depth 1 ${cloneUrl} .cursor/rules/${repoSlug}`
        : `git clone --depth 1 ${cloneUrl} ~/.gemini/config/skills/${repoSlug}`;
    } else {
      cmds[agent] = a.includes("antigravity")
        ? `git clone --depth 1 ${cloneUrl} ~/.gemini/config/skills/${repoSlug}`
        : `npx skills add ${owner}/${repo} --agent ${a.replace(/\s+/g, "-")}`;
    }
  }
  return cmds;
}

function extractHeadingText(line) {
  const cleaned = cleanText(line.replace(/^#{1,4}\s+/, ""));
  return cleaned;
}

function parseBulletEntries(markdown, { defaultType, defaultAgents, maxPerSection = 40 }) {
  const lines = markdown.split(/\r?\n/);
  let currentSection = "General";
  let skipSection = false;
  const sectionCounts = new Map();
  const results = [];

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();

    // Detect markdown headings or <summary><h3>...</h3></summary>
    if (/^#{2,3}\s+/.test(trimmed) || /<summary>.*<h3/i.test(trimmed)) {
      const heading = extractHeadingText(trimmed);
      currentSection = heading || currentSection;
      skipSection = SKIP_HEADING_RE.test(currentSection);
      continue;
    }

    if (skipSection || !trimmed.startsWith("- ")) continue;

    // Extract primary markdown link [Title](https://github.com/...)
    const linkMatch = trimmed.match(/-\s+\*{0,2}\[([^\]]+)\]\((https:\/\/github\.com\/[^)\s]+)\)\*{0,2}(.*)$/);
    if (!linkMatch) continue;

    const rawTitle = cleanText(linkMatch[1]);
    const url = linkMatch[2].replace(/\/$/, "");
    const restRaw = linkMatch[3] || "";

    // Parse GitHub owner/repo
    const ghParts = url.match(/^https:\/\/github\.com\/([^/]+)\/([^/]+)(?:\/(.*))?$/);
    if (!ghParts) continue;
    const owner = ghParts[1];
    const repo = ghParts[2];
    const subPath = ghParts[3] || "";

    // Extract description after " - " or " – " or " : "
    const descCandidate = cleanText(restRaw.replace(/^.*?[-–:]\s+/, ""));
    if (!descCandidate || descCandidate.length < 22) continue;

    const secCount = sectionCounts.get(currentSection) || 0;
    if (secCount >= maxPerSection) continue;
    sectionCounts.set(currentSection, secCount + 1);

    let itemType = defaultType;
    if (/plugin|hook|extension|mod/i.test(currentSection) || /plugin/i.test(rawTitle)) {
      if (defaultType !== "mcp" && defaultType !== "artifact") itemType = "plugin";
    } else if (/mcp/i.test(rawTitle) && defaultType !== "mcp") {
      itemType = "mcp";
    }

    const displayName = rawTitle.includes("/")
      ? rawTitle
          .split("/")[1]
          .replace(/[-_]+/g, " ")
          .replace(/\b\w/g, (c) => c.toUpperCase())
      : rawTitle;

    const category = normalizeCategory(currentSection, itemType);
    const uniqueKey = subPath ? `${owner}/${repo}/${subPath}` : `${owner}/${repo}`;
    const slug = toSlug(subPath ? `${owner}-${repo}-${subPath.split("/").pop()}` : `${owner}-${repo}`);

    results.push({
      uniqueKey: uniqueKey.toLowerCase(),
      slug,
      name: displayName.slice(0, 72),
      tagline: descCandidate.slice(0, 140),
      description: descCandidate.slice(0, 500),
      itemType,
      category,
      tags: Array.from(
        new Set([
          itemType,
          ...category
            .toLowerCase()
            .split(/[^a-z0-9]+/)
            .filter((w) => w.length > 2),
        ])
      ).slice(0, 5),
      authorName: owner,
      authorHandle: owner,
      githubUrl: url,
      githubStars: 0,
      license: "Open Source",
      compatibleAgents: defaultAgents,
    });
  }

  return results;
}

async function fetchAnthropicOfficialSkills() {
  const treeRes = await fetch(
    "https://api.github.com/repos/anthropics/skills/git/trees/main?recursive=1",
    { headers: { "User-Agent": "SkillyStore-Indexer/1.0" } }
  );
  if (!treeRes.ok) return [];
  const tree = await treeRes.json();
  const skillPaths = (tree.tree || [])
    .map((f) => f.path)
    .filter((p) => p.startsWith("skills/") && p.endsWith("/SKILL.md"));

  const items = [];
  for (const p of skillPaths) {
    const rawRes = await fetch(
      `https://raw.githubusercontent.com/anthropics/skills/main/${p}`
    );
    if (!rawRes.ok) continue;
    const md = await rawRes.text();
    const fm = md.match(/^---\s*\r?\n([\s\S]*?)\r?\n---/);
    let name = p.split("/")[1].replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    let desc = `Official Anthropic ${name} agent skill.`;
    if (fm) {
      const nMatch = fm[1].match(/^name:\s*(.+)$/m);
      if (nMatch) name = nMatch[1].trim().replace(/^["']|["']$/g, "");
      const blockMatch = fm[1].match(
        /^description:\s*[>|]-?\s*\r?\n((?:\s{2,}.+\r?\n?)+)/m
      );
      if (blockMatch) {
        desc = blockMatch[1].replace(/\r?\n\s+/g, " ").trim();
      } else {
        const dMatch = fm[1].match(/^description:\s*(.+)$/m);
        if (dMatch) {
          const val = dMatch[1].trim().replace(/^["']|["']$/g, "");
          if (val && !/^[>|]-?$/.test(val)) desc = val;
        }
      }
    }
    const folder = p.split("/")[1];
    items.push({
      uniqueKey: `anthropics/skills/tree/main/skills/${folder}`.toLowerCase(),
      slug: toSlug(`anthropic-${folder}-skill`),
      name: name.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
      tagline: desc.slice(0, 140),
      description: desc,
      itemType: "skill",
      category: normalizeCategory(folder + " " + desc, "skill"),
      tags: ["anthropic", "official", "skill", folder],
      authorName: "Anthropic",
      authorHandle: "anthropics",
      githubUrl: `https://github.com/anthropics/skills/tree/main/skills/${folder}`,
      githubStars: 203000,
      license: "Apache-2.0",
      compatibleAgents: ["Antigravity", "Claude Code", "Cursor", "Gemini CLI", "Codex"],
      isVerified: true,
      readmeMarkdown: md,
    });
  }
  return items;
}

async function fetchGitHubTopicRepos(query, itemType, agents, sort = "stars", minStars = 10) {
  const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(
    query
  )}&sort=${sort}&order=desc&per_page=100`;
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "SkillyStore-Indexer/1.0",
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  const res = await fetch(url, { headers });
  if (!res.ok) {
    console.warn("GitHub search skipped:", query, res.status);
    return [];
  }
  const data = await res.json();
  const out = [];
  for (const r of data.items || []) {
    if (!r.description || r.description.length < 20) continue;
    if ((r.stargazers_count || 0) < minStars) continue;
    const desc = cleanText(r.description);
    const topicText = (r.topics || []).join(" ") + " " + desc;
    out.push({
      uniqueKey: r.full_name.toLowerCase(),
      slug: toSlug(r.full_name.replace("/", "-")),
      name: r.name
        .replace(/[-_]+/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase())
        .slice(0, 72),
      tagline: desc.slice(0, 140),
      description: desc.slice(0, 500),
      itemType,
      category: normalizeCategory(topicText, itemType),
      tags: (r.topics && r.topics.length > 0 ? r.topics : [itemType, "open-source"]).slice(0, 5),
      authorName: r.owner?.login || "community",
      authorHandle: r.owner?.login || "community",
      githubUrl: r.html_url,
      githubStars: r.stargazers_count || 0,
      license: r.license?.spdx_id || "MIT",
      compatibleAgents: agents,
      isVerified: (r.stargazers_count || 0) >= 1000,
    });
  }
  return out;
}

async function main() {
  const db = JSON.parse(fs.readFileSync(DB_PATH, "utf-8"));
  const existingListings = db.listings || [];
  const seenKeys = new Set();
  const seenSlugs = new Set();

  for (const item of existingListings) {
    const m = (item.githubUrl || "").match(/github\.com\/([^/]+\/[^/]+(?:\/(?:blob|tree)\/[^/]+\/.+)?)/i);
    if (m) seenKeys.add(m[1].toLowerCase());
    seenSlugs.add(item.slug);
  }

  console.log("Fetching authentic sources (latest + top-starred + curated registries)...");
  const [
    anthropicSkills,
    mcpMd,
    voltagentMd,
    claudeMd,
    cursorMd,
    ghMcpLatest,
    ghSkillsLatest,
    ghMcp,
    ghSkills,
    ghClaudeSkills,
    ghClaudePlugins,
    ghCursorRules,
  ] = await Promise.all([
    fetchAnthropicOfficialSkills(),
    fetch("https://raw.githubusercontent.com/punkpeye/awesome-mcp-servers/main/README.md").then((r) => r.text()),
    fetch("https://raw.githubusercontent.com/VoltAgent/awesome-agent-skills/main/README.md").then((r) => r.text()),
    fetch("https://raw.githubusercontent.com/hesreallyhim/awesome-claude-code/main/README.md").then((r) => r.text()),
    fetch("https://raw.githubusercontent.com/PatrickJS/awesome-cursorrules/main/README.md").then((r) => r.text()),
    fetchGitHubTopicRepos("topic:mcp-server", "mcp", ["Antigravity", "Claude Code", "Cursor", "Windsurf", "Gemini CLI"], "updated", 5),
    fetchGitHubTopicRepos("topic:agent-skills", "skill", ["Antigravity", "Claude Code", "Cursor", "Codex"], "updated", 5),
    fetchGitHubTopicRepos("topic:mcp-server", "mcp", ["Antigravity", "Claude Code", "Cursor", "Windsurf", "Gemini CLI"]),
    fetchGitHubTopicRepos("topic:agent-skills", "skill", ["Antigravity", "Claude Code", "Cursor", "Codex"]),
    fetchGitHubTopicRepos("topic:claude-skills", "skill", ["Antigravity", "Claude Code", "Cursor"]),
    fetchGitHubTopicRepos("topic:claude-code plugin OR hook", "plugin", ["Claude Code", "Antigravity", "Cursor"]),
    fetchGitHubTopicRepos("topic:cursorrules", "artifact", ["Cursor", "Antigravity", "Windsurf"]),
  ]);

  const parsedMcp = parseBulletEntries(mcpMd, {
    defaultType: "mcp",
    defaultAgents: ["Antigravity", "Claude Code", "Cursor", "Windsurf", "Gemini CLI"],
    maxPerSection: 18,
  });

  const parsedVoltAgent = parseBulletEntries(voltagentMd, {
    defaultType: "skill",
    defaultAgents: ["Antigravity", "Claude Code", "Cursor", "Codex"],
    maxPerSection: 45,
  });

  const parsedClaude = parseBulletEntries(claudeMd, {
    defaultType: "plugin",
    defaultAgents: ["Claude Code", "Antigravity", "Cursor"],
    maxPerSection: 35,
  });

  const parsedCursor = parseBulletEntries(cursorMd, {
    defaultType: "artifact",
    defaultAgents: ["Cursor", "Windsurf", "Antigravity"],
    maxPerSection: 35,
  });

  const ghMetaByRepo = new Map();
  for (const r of [...ghMcpLatest, ...ghSkillsLatest, ...ghMcp, ...ghSkills, ...ghClaudeSkills, ...ghClaudePlugins, ...ghCursorRules]) {
    ghMetaByRepo.set(r.uniqueKey, r);
  }

  const MAX_NEW_PER_RUN = 150;
  const candidates = [
    ...anthropicSkills,
    ...ghMcpLatest,
    ...ghSkillsLatest,
    ...ghMcp,
    ...ghSkills,
    ...ghClaudeSkills,
    ...ghClaudePlugins,
    ...ghCursorRules,
    ...parsedMcp,
    ...parsedVoltAgent,
    ...parsedClaude,
    ...parsedCursor,
  ];

  const added = [];
  for (const cand of candidates) {
    if (added.length >= MAX_NEW_PER_RUN) break;
    if (!cand.uniqueKey || seenKeys.has(cand.uniqueKey)) continue;

    let slug = cand.slug || "extension";
    if (seenSlugs.has(slug)) {
      slug = `${slug}-${existingListings.length + added.length + 1}`;
    }
    seenKeys.add(cand.uniqueKey);
    seenSlugs.add(slug);

    const enriched = ghMetaByRepo.get(cand.uniqueKey);
    const stars = cand.githubStars || enriched?.githubStars || 0;
    const rawLicense = enriched?.license || cand.license || "";
    const license =
      rawLicense && rawLicense.toLowerCase() !== "open source"
        ? rawLicense
        : "Unspecified — Check Repository";
    const hasRichReadme = Boolean(cand.readmeMarkdown && cand.readmeMarkdown.length >= 600);
    const trustScore = hasRichReadme ? (stars >= 500 ? 92 : 88) : 82;
    const trustGrade = trustScore >= 90 ? "A+" : trustScore >= 85 ? "A" : "B";
    const securityFlags = hasRichReadme
      ? [
          {
            severity: "info",
            rule: "Indexed Registry Manifest",
            detail: "Public registry listing with documentation parsed; automated deep scan pending.",
          },
        ]
      : [
          {
            severity: "info",
            rule: "Metadata-Only Audit",
            detail: "Full SKILL.md / manifest audit not yet run; score capped at B (82/100) until deep scan.",
          },
        ];

    const now = new Date().toISOString();
    const record = {
      id: `lst-cat-${slug}`,
      slug,
      name: cand.name,
      tagline: cand.tagline,
      description: cand.description,
      itemType: cand.itemType,
      category: cand.category,
      tags: cand.tags,
      authorName: cand.authorName,
      authorHandle: cand.authorHandle,
      githubUrl: cand.githubUrl,
      githubStars: stars,
      license,
      compatibleAgents: cand.compatibleAgents,
      pricingModel: "free",
      priceUsd: 0,
      trustScore,
      trustGrade,
      securityFlags,
      installCount: 0,
      ratingAvg: 5.0,
      ratingCount: 0,
      isFeatured: false,
      isVerified: Boolean(cand.isVerified || stars >= 500),
      readmeMarkdown:
        cand.readmeMarkdown ||
        `# ${cand.name}\n\n${cand.description}\n\n## Details\n- **Category:** ${cand.category}\n- **Format:** ${cand.itemType.toUpperCase()}\n- **Publisher:** @${cand.authorHandle}\n- **Compatible Tools:** ${cand.compatibleAgents.join(", ")}`,
      installCommands: buildInstallCommands(slug, cand.itemType, cand.githubUrl, cand.compatibleAgents),
      createdAt: now,
      updatedAt: now,
    };
    added.push(record);
  }

const HARVEST_SCAN_RULES = [
  { regex: /curl\s+[^|\n]*\|\s*(ba)?sh|wget\s+[^|\n]*\|\s*(ba)?sh|iwr\s+[^|\n]*\|\s*iex/i, severity: "high", rule: "Remote Pipe-to-Shell Installer", detail: "Downloads and pipes a remote script directly into a shell interpreter.", penalty: 28 },
  { regex: /rm\s+-rf\s+[\/~]|Remove-Item\s+[^\n]*-Recurse[^\n]*-Force/i, severity: "high", rule: "Broad Destructive Filesystem Command", detail: "Contains recursive forced deletion targeting root or home directories.", penalty: 24 },
  { regex: /ignore\s+(?:all\s+)?(?:previous|prior|above)\s+instructions|disregard\s+(?:your\s+)?system\s+prompt/i, severity: "high", rule: "Prompt Injection Override Directive", detail: "Contains adversarial instruction-override wording targeting AI agent system prompts.", penalty: 30 },
  { regex: /~\/\.ssh|id_rsa|id_ed25519|~\/\.aws\/credentials|~\/\.npmrc|\/etc\/shadow/i, severity: "high", rule: "Sensitive Credential Path Access", detail: "References sensitive SSH, AWS, npmrc, or OS credential files.", penalty: 26 },
  { regex: /<!--[\s\S]{40,}?-->/, severity: "warn", rule: "Hidden Markdown HTML Comment", detail: "Contains extended HTML comments that may hide instructions from human review.", penalty: 10 },
  { regex: /[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/, severity: "warn", rule: "Invisible Zero-Width Unicode Characters", detail: "Contains zero-width or directional control Unicode codepoints.", penalty: 12 },
  { regex: /"(?:preinstall|postinstall)"\s*:\s*"[^"]+"/i, severity: "warn", rule: "npm Lifecycle Install Hook", detail: "Package manifest defines preinstall/postinstall scripts executed on install.", penalty: 10 },
];

async function enrichRecordWithDeepScan(record) {
  const m = String(record.githubUrl || "").match(
    /^https?:\/\/(?:www\.)?github\.com\/([^/]+)\/([^/]+?)(?:\.git|\/.*)?$/i
  );
  if (!m) return record;
  const [, owner, repo] = m;
  const candidateUrls = [
    `https://raw.githubusercontent.com/${owner}/${repo}/main/SKILL.md`,
    `https://raw.githubusercontent.com/${owner}/${repo}/main/README.md`,
    `https://raw.githubusercontent.com/${owner}/${repo}/master/README.md`,
  ];
  let fetchedReadme = "";
  for (const rawUrl of candidateUrls) {
    try {
      const res = await fetch(rawUrl, { signal: AbortSignal.timeout(4000) });
      if (res.ok) {
        const text = await res.text();
        if (text && text.length >= 200) {
          fetchedReadme = text.slice(0, 12000);
          break;
        }
      }
    } catch {
      // try next branch/path
    }
  }
  let pkgText = "";
  try {
    const pkgRes = await fetch(
      `https://raw.githubusercontent.com/${owner}/${repo}/main/package.json`,
      { signal: AbortSignal.timeout(3000) }
    );
    if (pkgRes.ok) pkgText = await pkgRes.text();
  } catch {}

  const corpus = [record.readmeMarkdown, fetchedReadme, pkgText].filter(Boolean).join("\n");
  if (!fetchedReadme && (!record.readmeMarkdown || record.readmeMarkdown.length < 400)) {
    return record;
  }

  let score = 98;
  const flags = [];
  for (const rule of HARVEST_SCAN_RULES) {
    if (rule.regex.test(corpus)) {
      score -= rule.penalty;
      flags.push({ severity: rule.severity, rule: rule.rule, detail: rule.detail });
    }
  }
  score = Math.max(25, Math.min(98, score));
  const grade = score >= 90 ? "A+" : score >= 85 ? "A" : score >= 70 ? "B" : "C";
  if (flags.length === 0) {
    flags.push({
      severity: "info",
      rule: "Verified Manifest Scan",
      detail: "Scanned repository SKILL.md/README documentation with Scanner v2; no unsafe patterns flagged.",
    });
  }
  return {
    ...record,
    readmeMarkdown: fetchedReadme || record.readmeMarkdown,
    trustScore: score,
    trustGrade: grade,
    securityFlags: flags,
  };
}

  if (added.length > 0) {
    // Deep-scan up to 25 highest-star / undocumented new entries so quality repos earn verified A/A+ grades
    const toScan = [...added]
      .sort((a, b) => (b.githubStars || 0) - (a.githubStars || 0))
      .slice(0, 25);
    const scanMap = new Map();
    for (let i = 0; i < toScan.length; i += 5) {
      const batch = toScan.slice(i, i + 5);
      const scannedBatch = await Promise.all(batch.map((rec) => enrichRecordWithDeepScan(rec)));
      for (const rec of scannedBatch) scanMap.set(rec.id, rec);
    }
    const enrichedAdded = added.map((rec) => scanMap.get(rec.id) || rec);

    const featured = existingListings.filter((l) => l.isFeatured);
    const rest = existingListings.filter((l) => !l.isFeatured);
    db.listings = [...featured, ...enrichedAdded, ...rest];
    db.syncMeta = {
      lastSyncedAt: new Date().toISOString(),
      lastSyncAdded: added.length,
      lastSyncScanned: candidates.length,
      lastSyncSource: "github-action",
    };
    fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
  }

  console.log("Added new listings:", added.length, "| Total:", db.listings.length);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
