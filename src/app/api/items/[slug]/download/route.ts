import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getListingBySlug, incrementInstallCount, recordTrafficEvent } from "@/lib/db";
import { fetchAuthenticDocsFromGitHubUrl } from "@/lib/github";
import {
  buildVerifiedInstallCommand,
  extractRealNpxPackage,
} from "@/lib/install-commands";
import {
  getCustomListingBySlugPersistent,
  recordQualifiedInstallCredit,
  saveCustomListingPersistent,
} from "@/lib/monetization";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const user = await getSessionUser();
  if (!user) {
    const accept = req.headers.get("accept") || "";
    if (accept.includes("text/html")) {
      return NextResponse.redirect(
        new URL(`/login?next=${encodeURIComponent(`/items/${slug}`)}`, req.url)
      );
    }
    return NextResponse.json(
      { error: "Sign in required to download extensions." },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(req.url);
  const track = searchParams.get("track") !== "0";

  const localRes = getListingBySlug(slug);
  let listing = localRes.listing;
  let isCustom = false;
  if (!listing) {
    listing = await getCustomListingBySlugPersistent(slug);
    isCustom = Boolean(listing);
  }
  if (!listing) {
    return NextResponse.json({ error: "Extension not found" }, { status: 404 });
  }

  if (track) {
    incrementInstallCount(slug);
    if (isCustom) {
      await saveCustomListingPersistent({
        ...listing,
        installCount: listing.installCount + 1,
      });
    }
    recordTrafficEvent({
      eventType: "download",
      path: `/items/${slug}`,
      slug,
      referrer: "Direct",
    });
    await recordQualifiedInstallCredit({
      slug: listing.slug,
      listingName: listing.name,
      actorEmail: user.email,
    });
  }

  const safeFileSlug = listing.slug.replace(/[^a-zA-Z0-9._-]/g, "-") || "extension";
  const fileExt = listing.itemType === "mcp" ? "json" : "md";
  const fileName =
    listing.itemType === "mcp"
      ? `${safeFileSlug}.mcp.json`
      : listing.itemType === "skill"
        ? `${safeFileSlug}-SKILL.md`
        : `${safeFileSlug}.${fileExt}`;

  const escapeYamlStr = (s: string) =>
    s.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/[\r\n]+/g, " ");

  let payload = "";
  if (listing.itemType === "mcp") {
    const realNpxPkg = extractRealNpxPackage(listing.installCommands);
    const setupCmd = buildVerifiedInstallCommand({
      agent: listing.compatibleAgents[0] || "Antigravity",
      slug: listing.slug,
      itemType: listing.itemType,
      githubUrl: listing.githubUrl,
      existingCommands: listing.installCommands,
    });

    payload = JSON.stringify(
      {
        name: listing.name,
        slug: listing.slug,
        version: "1.0.0",
        publisher: listing.authorHandle,
        sourceRepository: listing.githubUrl,
        compatibleAgents: listing.compatibleAgents,
        installCommand: setupCmd,
        mcpServers: realNpxPkg
          ? {
              [listing.slug]: {
                command: "npx",
                args: ["-y", realNpxPkg],
              },
            }
          : {
              [listing.slug]: {
                command: "git",
                args: ["clone", "--depth", "1", listing.githubUrl],
                note: "Clone the verified GitHub repository above and follow its README to configure runtime command and environment variables.",
              },
            },
      },
      null,
      2
    );
  } else {
    let docs = listing.readmeMarkdown;
    if (listing.id.startsWith("lst-cat-") && listing.githubUrl && docs.length < 700) {
      const remoteDocs = await fetchAuthenticDocsFromGitHubUrl(
        listing.githubUrl,
        listing.itemType
      );
      if (remoteDocs) docs = remoteDocs;
    }
    const terminalInstall = buildVerifiedInstallCommand({
      agent: "Claude Code",
      slug: listing.slug,
      itemType: listing.itemType,
      githubUrl: listing.githubUrl,
      existingCommands: listing.installCommands,
    });
    payload = `---
name: ${safeFileSlug}
title: "${escapeYamlStr(listing.name)}"
description: "${escapeYamlStr(listing.tagline)}"
type: ${listing.itemType}
publisher: ${listing.authorHandle}
license: ${listing.license}
repository: "${escapeYamlStr(listing.githubUrl)}"
---

> **Verified Source:** ${listing.githubUrl}
> **Local CLI Install:** \`${terminalInstall}\`

${docs}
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
