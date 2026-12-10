import { NextRequest, NextResponse } from "next/server";
import { getClientIp } from "@/lib/auth";
import { getListingBySlug } from "@/lib/db";
import { getCustomListingBySlugPersistent } from "@/lib/monetization";
import {
  computeContentSha256,
  incrementTeamVerifyUsage,
  isListingBlockedPersistent,
  verifyOrgTokenForSlug,
} from "@/lib/store-redis-ext";
import { checkAuthRateLimit } from "@/lib/user-store";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const { searchParams } = new URL(req.url);
  const org = (searchParams.get("org") || "").trim().toLowerCase();
  const auth = req.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";

  let authorizedOrg: string | null = null;
  if (org && token) {
    const policy = await verifyOrgTokenForSlug(org, token);
    if (!policy) {
      return NextResponse.json(
        { error: "Invalid organization slug or org token." },
        { status: 401 }
      );
    }
    authorizedOrg = policy.orgSlug;
    await incrementTeamVerifyUsage(policy.orgSlug);
  } else {
    const ip = getClientIp(req);
    const limit = await checkAuthRateLimit(`trust-api:${ip}`, 30, 3600);
    if (!limit.allowed) {
      return NextResponse.json(
        {
          error: `Public Trust API limit (30 checks/hr) reached. Pass Authorization: Bearer <SKILLY_ORG_TOKEN>&org=<slug> for team quotas.`,
          retryAfterSec: limit.retryAfterSec,
          upgradeUrl: "/teams",
        },
        { status: 429 }
      );
    }
  }

  const local = getListingBySlug(slug).listing;
  const listing = local || (await getCustomListingBySlugPersistent(slug));
  if (!listing) {
    return NextResponse.json({ error: "Extension not found" }, { status: 404 });
  }

  const blocked = await isListingBlockedPersistent(slug, listing.githubUrl);
  const contentSha256 = computeContentSha256({
    slug: listing.slug,
    githubUrl: listing.githubUrl,
    readmeMarkdown: listing.readmeMarkdown,
    trustScore: listing.trustScore,
  });

  const auditDepth =
    listing.trustGrade === "A+" || listing.trustGrade === "A"
      ? "deep-audited"
      : listing.trustGrade === "B"
        ? "metadata-checked"
        : "review-flagged";

  return NextResponse.json(
    {
      slug: listing.slug,
      name: listing.name,
      itemType: listing.itemType,
      githubUrl: listing.githubUrl,
      license: listing.license,
      trustScore: listing.trustScore,
      trustGrade: listing.trustGrade,
      auditDepth,
      isVerified: listing.isVerified,
      blocked,
      contentSha256,
      securityFlags: listing.securityFlags,
      authorizedOrg,
      badgeUrl: `/api/badge/${encodeURIComponent(listing.slug)}`,
      checkedAt: new Date().toISOString(),
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=1800",
      },
    }
  );
}
