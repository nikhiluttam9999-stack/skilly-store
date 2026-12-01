import { NextRequest, NextResponse } from "next/server";
import { getListingBySlug, incrementInstallCount, recordTrafficEvent } from "@/lib/db";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const { searchParams } = new URL(req.url);
  const track = searchParams.get("track") !== "0";

  const { listing } = getListingBySlug(slug);
  if (!listing) {
    return NextResponse.json({ error: "Extension not found" }, { status: 404 });
  }

  if (track) {
    incrementInstallCount(slug);
    recordTrafficEvent({
      eventType: "download",
      path: `/items/${slug}`,
      slug,
      referrer: "Direct",
    });
  }

  const fileExt = listing.itemType === "mcp" ? "json" : "md";
  const fileName =
    listing.itemType === "mcp"
      ? `${listing.slug}.mcp.json`
      : listing.itemType === "skill"
        ? `${listing.slug}-SKILL.md`
        : `${listing.slug}.${fileExt}`;

  let payload = "";
  if (listing.itemType === "mcp") {
    payload = JSON.stringify(
      {
        name: listing.name,
        slug: listing.slug,
        version: "1.0.0",
        publisher: listing.authorHandle,
        compatibleAgents: listing.compatibleAgents,
        mcpServers: {
          [listing.slug]: {
            command: "npx",
            args: ["-y", `@skilly-store/${listing.slug}`],
          },
        },
      },
      null,
      2
    );
  } else {
    payload = `---
name: ${listing.slug}
title: "${listing.name}"
description: "${listing.tagline.replace(/"/g, '\\"')}"
type: ${listing.itemType}
publisher: ${listing.authorHandle}
license: ${listing.license}
---

${listing.readmeMarkdown}
`;
  }

  return new NextResponse(payload, {
    status: 200,
    headers: {
      "Content-Type":
        fileExt === "json"
          ? "application/json; charset=utf-8"
          : "text/markdown; charset=utf-8",
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Cache-Control": "no-store",
    },
  });
}
