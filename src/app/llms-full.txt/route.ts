import { NextResponse } from "next/server";
import { getDeviceCompatibility } from "@/lib/compatibility";
import { getCatalogStats, getListingSummaries } from "@/lib/db";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function GET() {
  const stats = getCatalogStats();
  const top100 = [...getListingSummaries()]
    .sort(
      (a, b) =>
        (b.isFeatured ? 10_000_000 : 0) +
        b.githubStars -
        ((a.isFeatured ? 10_000_000 : 0) + a.githubStars)
    )
    .slice(0, 100);

  const lines: string[] = [
    "# Skilly Store — Extended Catalog Index (Top 100 Verified Extensions)",
    "",
    `Total indexed catalog: ${stats.total.toLocaleString()} listings (${stats.skills} Skills, ${stats.mcps} MCPs, ${stats.plugins} Plugins, ${stats.artifacts} Artifacts) across ${stats.categories} categories.`,
    `Full directory & search: ${SITE_URL}/`,
    "",
  ];

  for (const item of top100) {
    const compat = getDeviceCompatibility(item);
    lines.push(
      `## ${item.name} (${item.itemType.toUpperCase()})`,
      `- URL: ${SITE_URL}/items/${encodeURIComponent(item.slug)}`,
      `- Category: ${item.category}`,
      `- Publisher: @${item.authorHandle}`,
      `- Trust Grade: ${item.trustGrade} (${item.trustScore}/100)`,
      `- Device Compatibility: ${compat.shortBadge} (${compat.runtimeLabel})`,
      `- Compatible Agents: ${item.compatibleAgents.join(", ")}`,
      `- Stars / License: ${item.githubStars.toLocaleString()} stars | ${item.license}`,
      `- Summary: ${item.tagline}`,
      ""
    );
  }

  return new NextResponse(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
