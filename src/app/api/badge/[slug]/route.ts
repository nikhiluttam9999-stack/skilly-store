import { NextRequest, NextResponse } from "next/server";
import { getListingBySlug } from "@/lib/db";
import { getCustomListingBySlugPersistent } from "@/lib/monetization";

export const revalidate = 3600;

function escapeXml(str: string): string {
  return str.replace(/[<>&'"]/g, (ch) =>
    ch === "<"
      ? "&lt;"
      : ch === ">"
        ? "&gt;"
        : ch === "&"
          ? "&amp;"
          : ch === "'"
            ? "&apos;"
            : "&quot;"
  );
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const cleanSlug = slug.replace(/\.svg$/i, "");
  const local = getListingBySlug(cleanSlug).listing;
  const listing = local || (await getCustomListingBySlugPersistent(cleanSlug));

  const label = "Skilly Store";
  const value = listing
    ? `${listing.trustGrade} (${listing.trustScore}/100) · Verified`
    : "Directory";
  const color = !listing
    ? "#64748b"
    : listing.trustGrade === "A+" || listing.trustGrade === "A"
      ? "#10b981"
      : listing.trustGrade === "B"
        ? "#0ea5e9"
        : "#f59e0b";

  const leftWidth = 86;
  const rightWidth = Math.max(96, value.length * 6.8 + 20);
  const totalWidth = leftWidth + rightWidth;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}" height="20" role="img" aria-label="${escapeXml(label)}: ${escapeXml(value)}">
  <linearGradient id="s" x2="0" y2="100%">
    <stop offset="0" stop-color="#bbb" stop-opacity=".1"/>
    <stop offset="1" stop-opacity=".1"/>
  </linearGradient>
  <clipPath id="r">
    <rect width="${totalWidth}" height="20" rx="4" fill="#fff"/>
  </clipPath>
  <g clip-path="url(#r)">
    <rect width="${leftWidth}" height="20" fill="#1e293b"/>
    <rect x="${leftWidth}" width="${rightWidth}" height="20" fill="${color}"/>
    <rect width="${totalWidth}" height="20" fill="url(#s)"/>
  </g>
  <g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" text-rendering="geometricPrecision" font-size="11">
    <text x="${leftWidth / 2}" y="14">${escapeXml(label)}</text>
    <text x="${leftWidth + rightWidth / 2}" y="14" font-weight="bold">${escapeXml(value)}</text>
  </g>
</svg>`;

  return new NextResponse(svg, {
    status: 200,
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
