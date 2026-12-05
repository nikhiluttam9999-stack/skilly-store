import type { MetadataRoute } from "next";
import { getListingSummaries } from "@/lib/db";
import { GUIDES } from "@/lib/guides";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-dynamic";

const BASE_URL = SITE_URL;

function parseDate(value?: string): Date {
  if (!value) return new Date();
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

export default function sitemap(): MetadataRoute.Sitemap {
  const listings = getListingSummaries();
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${BASE_URL}/`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${BASE_URL}/guides`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${BASE_URL}/company`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.7,
    },
    ...GUIDES.map((g) => ({
      url: `${BASE_URL}/guides/${encodeURIComponent(g.slug)}`,
      lastModified: parseDate(g.updatedAt || g.publishedAt),
      changeFrequency: "weekly" as const,
      priority: 0.85,
    })),
    {
      url: `${BASE_URL}/creator`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.7,
    },
    {
      url: `${BASE_URL}/submit`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.7,
    },
    {
      url: `${BASE_URL}/login`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${BASE_URL}/privacy`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: `${BASE_URL}/terms`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.3,
    },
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

  const categoryRoutes: MetadataRoute.Sitemap = Array.from(
    categoryLastMod.entries()
  )
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([category, lastModified]) => ({
      url: `${BASE_URL}/?category=${encodeURIComponent(category)}`,
      lastModified,
      changeFrequency: "daily",
      priority: 0.85,
    }));

  const listingRoutes: MetadataRoute.Sitemap = listings.map((item) => ({
    url: `${BASE_URL}/items/${encodeURIComponent(item.slug)}`,
    lastModified: parseDate(item.updatedAt || item.createdAt),
    changeFrequency: "weekly",
    priority: item.isFeatured ? 0.9 : 0.8,
  }));

  return [...staticRoutes, ...categoryRoutes, ...listingRoutes];
}
