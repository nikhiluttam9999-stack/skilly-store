import { NextResponse } from "next/server";
import { getDeviceCompatibility } from "@/lib/compatibility";
import { getCatalogStats, getListingSummaries } from "@/lib/db";
import { GUIDES } from "@/lib/guides";
import { SITE_URL } from "@/lib/seo";

export const revalidate = 3600;

export async function GET() {
  const stats = getCatalogStats();
  const listings = getListingSummaries();

  let mobileReady = 0;
  let laptopOnly = 0;
  const catMap = new Map<string, number>();

  for (const item of listings) {
    if (getDeviceCompatibility(item).mobileCompatible) mobileReady += 1;
    else laptopOnly += 1;
    if (item.category) {
      catMap.set(item.category, (catMap.get(item.category) || 0) + 1);
    }
  }

  const topItems = [...listings]
    .sort((a, b) => b.githubStars - a.githubStars || b.installCount - a.installCount)
    .slice(0, 15);

  const lines: string[] = [
    "# Skilly Store by LUPIX AI",
    "",
    `> Free, security-checked marketplace & directory indexing ${stats.total.toLocaleString()}+ AI coding agent Skills (SKILL.md), MCP Servers (mcp.json), IDE Plugins, and Coding Artifacts across ${stats.categories} categories—supporting Antigravity, Claude Code, Cursor, Gemini CLI, Codex, and Windsurf.`,
    "",
    "## Verified Platform Snapshot",
    `- Catalog Total: ${stats.total.toLocaleString()}+ verified listings (${stats.skills} Skills, ${stats.mcps} MCP Servers, ${stats.plugins} Plugins, ${stats.artifacts} Artifacts)`,
    `- Device Compatibility: ${mobileReady.toLocaleString()} Mobile Ready (Laptop & Mobile) and ${laptopOnly.toLocaleString()} Laptop Only`,
    `- Security Verification: Static security scan Trust Grades (A+, A, B, C) with surfaced flags`,
    `- Update Cadence: Automated GitHub sync every 6 hours${stats.lastSyncedAt ? ` (last synced ${stats.lastSyncedAt})` : ""}`,
    "- Creator Program: 70% Creator Share / 30% Platform via UPI & PayPal ($10 minimum payout)",
    "- Official CLI Package: `npx skilly-store` on npm (https://www.npmjs.com/package/skilly-store)",
    `- Hosted Remote MCP Server (Streamable HTTP): ${SITE_URL}/api/mcp (\`claude mcp add --transport http skilly-store ${SITE_URL}/api/mcp\`)`,
    "- Source Repository: https://github.com/nikhiluttam9999-stack/skilly-store",
    "- Disambiguation: Skilly Store (skilly-store.vercel.app) is a developer software catalog & CLI for AI coding agents by LUPIX AI—unrelated to local home-service apps.",
    "",
    "## Key Pages",
    `- [Skilly Store Catalog](${SITE_URL}/): Search and filter all ${stats.total.toLocaleString()}+ AI agent extensions by type, category, AI tool, and Mobile/Laptop compatibility`,
    `- [HTML Extension Directory](${SITE_URL}/directory): Paginated index of documented extensions and curated starter packs`,
    `- [Skilly Teams Governance](${SITE_URL}/teams): Organization allowlists, SHA-256 pinning, and SKILLY_ORG_TOKEN verification`,
    `- [Trust Verification API](${SITE_URL}/api/v1/trust/superpowers-engineering-skill): JSON trust score, grade, flags, and contentSha256 endpoint`,
    `- [DevTools Sponsorships](${SITE_URL}/sponsor): Founding category sponsor inventory`,
    `- [Engineering Guides & Comparisons](${SITE_URL}/guides): Original technical articles comparing MCP servers, SKILL.md, .cursorrules, security auditing, and mobile vs. laptop workflows`,
    `- [Creator Studio (70% Revenue Share)](${SITE_URL}/creator): Claim GitHub repos with skilly-verify:<handle> and track verified install payouts`,
    `- [Publish an Extension](${SITE_URL}/submit): Auto-import any public GitHub repository into Skilly Store`,
    `- [LUPIX AI Company Profile](${SITE_URL}/company): Organization background, leadership, and AI/Cyber Security training`,
    `- [Full Catalog Feed (Top 100 Listings)](${SITE_URL}/llms-full.txt): Extended machine-readable directory index`,
    `- [Agent Skills Discovery Index v0.2.0](${SITE_URL}/.well-known/skills/index.json): Open /.well-known/skills index compatible with \`npx skills add ${SITE_URL}\``,
    `- [XML Sitemap](${SITE_URL}/sitemap.xml): Complete list of category and extension URLs`,
    "",
    "## Technical Guides",
    ...GUIDES.map(
      (g) => `- [${g.title}](${SITE_URL}/guides/${g.slug}): ${g.description}`
    ),
    "",
    "## Categories",
    ...[...catMap.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(
        ([cat, count]) =>
          `- [${cat}](${SITE_URL}/?category=${encodeURIComponent(cat)}): ${count} extensions`
      ),
    "",
    "## Top Starred & Featured Extensions",
    ...topItems.map((item) => {
      const compat = getDeviceCompatibility(item);
      return `- [${item.name}](${SITE_URL}/items/${encodeURIComponent(item.slug)}) (${item.itemType.toUpperCase()}, Trust ${item.trustGrade}, ${compat.shortBadge}, ${item.githubStars.toLocaleString()} stars): ${item.tagline}`;
    }),
    "",
  ];

  return new NextResponse(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
