import { NextRequest, NextResponse } from "next/server";
import { getListingBySlug } from "@/lib/db";
import { getCustomListingBySlugPersistent } from "@/lib/monetization";
import {
  computeContentSha256,
  incrementTeamVerifyUsage,
  isListingBlockedPersistent,
  verifyOrgTokenForSlug,
} from "@/lib/store-redis-ext";

const GRADE_RANK: Record<string, number> = {
  "A+": 4,
  A: 3,
  B: 2,
  C: 1,
};

const FREE_MONTHLY_VERIFY_LIMIT = 100;

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const org = (searchParams.get("org") || "").trim().toLowerCase();
  const slug = (searchParams.get("slug") || "").trim();
  const auth = req.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";

  if (!org || !slug || !token) {
    return NextResponse.json(
      { error: "org, slug, and Bearer org token are required." },
      { status: 400 }
    );
  }

  const policy = await verifyOrgTokenForSlug(org, token);
  if (!policy) {
    return NextResponse.json(
      { allowed: false, error: "Invalid organization slug or org token." },
      { status: 401 }
    );
  }

  const monthlyChecks = await incrementTeamVerifyUsage(policy.orgSlug);
  if (monthlyChecks > FREE_MONTHLY_VERIFY_LIMIT && policy.allowedSlugs.length > 10) {
    return NextResponse.json(
      {
        allowed: false,
        monthlyChecks,
        monthlyLimit: FREE_MONTHLY_VERIFY_LIMIT,
        upgradeUrl: "/teams#pricing",
        reason: `Free Skilly Teams quota (${FREE_MONTHLY_VERIFY_LIMIT} checks/month) reached for orgs with >10 allowlisted slugs.`,
      },
      { status: 429 }
    );
  }

  const local = getListingBySlug(slug).listing;
  const listing = local || (await getCustomListingBySlugPersistent(slug));
  if (!listing || (await isListingBlockedPersistent(slug, listing.githubUrl))) {
    return NextResponse.json(
      { allowed: false, reason: "Extension not found or removed via takedown." },
      { status: 404 }
    );
  }

  const contentSha256 = computeContentSha256({
    slug: listing.slug,
    githubUrl: listing.githubUrl,
    readmeMarkdown: listing.readmeMarkdown,
    trustScore: listing.trustScore,
  });

  const actualRank = GRADE_RANK[listing.trustGrade] || 0;
  const minRank = GRADE_RANK[policy.minTrustGrade] || 3;

  if (actualRank < minRank) {
    return NextResponse.json({
      allowed: false,
      orgSlug: policy.orgSlug,
      slug: listing.slug,
      minTrustGrade: policy.minTrustGrade,
      actualTrustGrade: listing.trustGrade,
      requireShaPin: policy.requireShaPin,
      contentSha256,
      monthlyChecks,
      reason: `Blocked by ${policy.orgName} policy: Trust Grade ${listing.trustGrade} is below minimum ${policy.minTrustGrade}.`,
    });
  }

  if (policy.allowedSlugs.length > 0 && !policy.allowedSlugs.includes(listing.slug)) {
    return NextResponse.json({
      allowed: false,
      orgSlug: policy.orgSlug,
      slug: listing.slug,
      minTrustGrade: policy.minTrustGrade,
      actualTrustGrade: listing.trustGrade,
      requireShaPin: policy.requireShaPin,
      contentSha256,
      monthlyChecks,
      reason: `Blocked by ${policy.orgName} policy: "${listing.slug}" is not in the approved organization allowlist.`,
    });
  }

  return NextResponse.json({
    allowed: true,
    orgSlug: policy.orgSlug,
    orgName: policy.orgName,
    slug: listing.slug,
    minTrustGrade: policy.minTrustGrade,
    actualTrustGrade: listing.trustGrade,
    requireShaPin: policy.requireShaPin,
    contentSha256,
    monthlyChecks,
    reason: `Approved by ${policy.orgName} policy.`,
  });
}
