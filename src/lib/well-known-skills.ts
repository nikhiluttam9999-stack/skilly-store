import crypto from "crypto";
import { getAllListings } from "./db";
import { buildVerifiedInstallCommand } from "./install-commands";
import { SITE_URL } from "./seo";
import { Listing } from "./types";

const WELL_KNOWN_SCHEMA = "https://schemas.agentskills.io/discovery/0.2.0/schema.json";
const MAX_INDEX_SKILLS = 1500;

function normalizeSkillName(rawSlug: string): string {
  const cleaned = rawSlug
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64)
    .replace(/-+$/, "");
  return cleaned || "skill";
}

function escapeYaml(value: string): string {
  return String(value || "")
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .replace(/[\r\n]+/g, " ")
    .trim();
}

export function renderWellKnownSkillMd(listing: Listing, skillName?: string): string {
  const normalizedName = skillName || normalizeSkillName(listing.slug);
  const rawDesc = (listing.tagline || listing.description || listing.name)
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 1024);
  const installCmd = buildVerifiedInstallCommand({
    agent: "Claude Code",
    slug: listing.slug,
    itemType: listing.itemType,
    githubUrl: listing.githubUrl,
    existingCommands: listing.installCommands,
  });

  return `---
name: ${normalizedName}
description: "${escapeYaml(rawDesc)}"
license: "${escapeYaml(listing.license || "MIT")}"
metadata:
  publisher: "${escapeYaml(listing.authorHandle)}"
  trustGrade: "${escapeYaml(listing.trustGrade)}"
  repository: "${escapeYaml(listing.githubUrl)}"
  sourceUrl: "${SITE_URL}/items/${encodeURIComponent(listing.slug)}"
---

# ${listing.name}

${rawDesc}

## Verified Source & Install
- **Skilly Store Page:** ${SITE_URL}/items/${encodeURIComponent(listing.slug)}
- **GitHub Repository:** ${listing.githubUrl}
- **CLI Install:** \`${installCmd}\`

${listing.readmeMarkdown || listing.description}
`;
}

export function buildDiscoveryIndex(prefix = "/.well-known/skills") {
  const all = getAllListings().filter((l) => l.itemType === "skill");
  const sorted = [...all].sort(
    (a, b) =>
      (b.isFeatured ? 1000000 : 0) +
      b.installCount * 2 +
      b.githubStars -
      ((a.isFeatured ? 1000000 : 0) + a.installCount * 2 + a.githubStars)
  );

  const usedNames = new Set<string>();
  const skills: Array<{
    name: string;
    description: string;
    type: "skill-md";
    url: string;
    digest: string;
  }> = [];

  for (const listing of sorted) {
    if (skills.length >= MAX_INDEX_SKILLS) break;
    const name = normalizeSkillName(listing.slug);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name) || usedNames.has(name)) continue;

    const description = (listing.tagline || listing.description || listing.name)
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 1024);
    if (!description) continue;

    usedNames.add(name);
    const md = renderWellKnownSkillMd(listing, name);
    const digest = `sha256:${crypto.createHash("sha256").update(md, "utf8").digest("hex")}`;

    skills.push({
      name,
      description,
      type: "skill-md",
      url: `${SITE_URL}${prefix}/${name}.md`,
      digest,
    });
  }

  skills.sort((a, b) => a.name.localeCompare(b.name));

  return {
    $schema: WELL_KNOWN_SCHEMA,
    skills,
  };
}

export function findSkillListingForWellKnownParam(rawParam: string): {
  listing: Listing;
  normalizedName: string;
} | null {
  const cleanName = rawParam.replace(/\.md$/i, "");
  const allSkills = getAllListings().filter((l) => l.itemType === "skill");
  const exact = allSkills.find(
    (l) => l.slug === cleanName || normalizeSkillName(l.slug) === cleanName
  );
  if (!exact) return null;
  return {
    listing: exact,
    normalizedName: normalizeSkillName(exact.slug),
  };
}
