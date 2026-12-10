import type { MetadataRoute } from "next";
import { getAllListings } from "@/lib/db";
import { GUIDES } from "@/lib/guides";
import { PACKS } from "@/lib/packs";
import { SITE_URL, slugifySegment } from "@/lib/seo";
import { listBlockedKeys } from "@/lib/store-redis-ext";

export const revalidate = 3600;

const BASE_URL = SITE_URL;
const AGENT_SLUGS = [
  "antigravity",
  "claude-code",
  "cursor",
  "gemini-cli",
  "codex",
  "windsurf",
];

function parseDate(value?: string): Date {
  if (!value) return new Date();
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const blocked = await listBlockedKeys();
  const listings = getAllListings().filter((item) => {
    if (blocked.has(`slug:${item.slug.toLowerCase()}`)) return false;
    if (
      item.githubUrl &&
      blocked.has(`repo:${item.githubUrl.trim().toLowerCase().replace(/\/+$/, "")}`)
    ) {
      return false;
    }
    return true;
  });
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${BASE_URL}/`, lastModified: now, changeFrequency: "daily", priority: 1.0 },
    { url: `${BASE_URL}/directory`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${BASE_URL}/mcp`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${BASE_URL}/teams`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${BASE_URL}/sponsor`, lastModified: now, changeFrequency: "weekly", priority: 0.75 },
    { url: `${BASE_URL}/guides`, lastModified: now, changeFrequency: "weekly", priority: 0.85 },
    { url: `${BASE_URL}/company`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    ...PACKS.map((p) => ({
      url: `${BASE_URL}/packs/${encodeURIComponent(p.slug)}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.85,
    })),
    ...GUIDES.map((g) => ({
      url: `${BASE_URL}/guides/${encodeURIComponent(g.slug)}`,
      lastModified: parseDate(g.updatedAt || g.publishedAt),
      changeFrequency: "weekly" as const,
      priority: 0.85,
    })),
    ...AGENT_SLUGS.map((a) => ({
      url: `${BASE_URL}/agent/${a}`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.85,
    })),
    { url: `${BASE_URL}/creator`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${BASE_URL}/submit`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${BASE_URL}/privacy`, lastModified: now, changeFrequency: "monthly", priority: 0.3 },
    { url: `${BASE_URL}/terms`, lastModified: now, changeFrequency: "monthly", priority: 0.3 },
  ];

  const categoryLastMod = new Map<string, Date>();
  for (const item of listings) {
    const category = item.category?.trim();
    if (!category) continue;
    const itemDate = parseDate(item.updatedAt || item.createdAt);
    const existing = categoryLastMod.get(category);
    if (!existing || itemDate > existing) {
      categoryLastMod.set(category, itemDate);
    }
  }

  const categoryRoutes: MetadataRoute.Sitemap = Array.from(categoryLastMod.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([category, lastModified]) => ({
      url: `${BASE_URL}/category/${slugifySegment(category)}`,
      lastModified,
      changeFrequency: "daily",
      priority: 0.85,
    }));

  // Index only substantive pages in sitemap.xml to prevent thin-content penalties
  const richListings = listings.filter(
    (item) =>
      item.isFeatured ||
      item.githubStars >= 500 ||
      (item.readmeMarkdown || "").length >= 600
  );

  const listingRoutes: MetadataRoute.Sitemap = richListings.map((item) => ({
    url: `${BASE_URL}/items/${encodeURIComponent(item.slug)}`,
    lastModified: parseDate(item.updatedAt || item.createdAt),
    changeFrequency: "weekly",
    priority: item.isFeatured ? 0.9 : 0.8,
  }));

  return [...staticRoutes, ...categoryRoutes, ...listingRoutes];
}
