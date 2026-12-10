import { getAllListings } from "@/lib/db";
import { GUIDES } from "@/lib/guides";
import { SITE_URL } from "@/lib/seo";
import { listBlockedKeys } from "@/lib/store-redis-ext";

export const revalidate = 3600;

function escapeXml(str: string): string {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  const blocked = await listBlockedKeys();
  const topAudited = getAllListings()
    .filter((l) => {
      if (blocked.has(`slug:${l.slug.toLowerCase()}`)) return false;
      return l.trustGrade === "A+" || l.trustGrade === "A";
    })
    .sort(
      (a, b) =>
        new Date(b.updatedAt || b.createdAt).getTime() -
        new Date(a.updatedAt || a.createdAt).getTime()
    )
    .slice(0, 40);

  const itemsXml = [
    ...GUIDES.map((g) => {
      const url = `${SITE_URL}/guides/${encodeURIComponent(g.slug)}`;
      const pubDate = new Date(g.updatedAt || g.publishedAt).toUTCString();
      return `    <item>
      <title>${escapeXml(g.title)}</title>
      <link>${escapeXml(url)}</link>
      <guid isPermaLink="true">${escapeXml(url)}</guid>
      <pubDate>${escapeXml(pubDate)}</pubDate>
      <description>${escapeXml(g.description)}</description>
    </item>`;
    }),
    ...topAudited.map((l) => {
      const url = `${SITE_URL}/items/${encodeURIComponent(l.slug)}`;
      const pubDate = new Date(l.updatedAt || l.createdAt).toUTCString();
      return `    <item>
      <title>${escapeXml(`${l.name} (Trust ${l.trustGrade} · ${l.itemType.toUpperCase()})`)}</title>
      <link>${escapeXml(url)}</link>
      <guid isPermaLink="true">${escapeXml(url)}</guid>
      <pubDate>${escapeXml(pubDate)}</pubDate>
      <description>${escapeXml(l.tagline || l.description)}</description>
    </item>`;
    }),
  ].join("\n");

  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Skilly Store — Verified AI Skills, MCP Servers &amp; Guides</title>
    <link>${escapeXml(SITE_URL)}</link>
    <atom:link href="${escapeXml(`${SITE_URL}/feed.xml`)}" rel="self" type="application/rss+xml" />
    <description>Latest security-audited AI agent skills, MCP servers, IDE plugins, and developer engineering guides.</description>
    <language>en-us</language>
    <lastBuildDate>${escapeXml(new Date().toUTCString())}</lastBuildDate>
${itemsXml}
  </channel>
</rss>`;

  return new Response(rss, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
