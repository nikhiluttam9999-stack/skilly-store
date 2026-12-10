import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import {
  listTeamsForOwner,
  RESERVED_ORG_SLUGS,
  upsertTeamPolicy,
} from "@/lib/store-redis-ext";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  const teams = await listTeamsForOwner(user.email);
  return NextResponse.json({
    teams: teams.map(({ tokenHash: _th, ...safe }) => {
      void _th;
      return safe;
    }),
  });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const orgSlug = String(body.orgSlug || "")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  if (!orgSlug || orgSlug.length < 2) {
    return NextResponse.json(
      { error: "Organization slug must be at least 2 alphanumeric/hyphen characters." },
      { status: 400 }
    );
  }

  const minTrustGrade =
    body.minTrustGrade === "A+" ||
    body.minTrustGrade === "A" ||
    body.minTrustGrade === "B" ||
    body.minTrustGrade === "C"
      ? body.minTrustGrade
      : "A";

  const allowedSlugs = Array.isArray(body.allowedSlugs)
    ? body.allowedSlugs.map((s: unknown) => String(s).trim()).filter(Boolean)
    : String(body.allowedSlugs || "")
        .split(/[\s,]+/)
        .map((s) => s.trim())
        .filter(Boolean);

  const existingOwned = await listTeamsForOwner(user.email);
  const { getTeamPolicyBySlug } = await import("@/lib/store-redis-ext");
  const current = await getTeamPolicyBySlug(orgSlug);
  if (!current && RESERVED_ORG_SLUGS.has(orgSlug) && user.role !== "admin") {
    return NextResponse.json(
      { error: "This brand organization slug is reserved. Contact hello@lupixai.com to verify ownership." },
      { status: 403 }
    );
  }
  if (current && current.ownerEmail !== user.email && existingOwned.every((t) => t.orgSlug !== orgSlug)) {
    return NextResponse.json(
      { error: "This organization slug is already claimed by another team owner." },
      { status: 403 }
    );
  }

  const result = await upsertTeamPolicy({
    orgSlug,
    orgName: String(body.orgName || orgSlug),
    ownerEmail: user.email,
    minTrustGrade,
    requireShaPin: Boolean(body.requireShaPin),
    allowedSlugs,
    rotateToken: Boolean(body.rotateToken),
  });

  const { tokenHash: _th, ...safePolicy } = result.policy;
  void _th;

  return NextResponse.json(
    {
      policy: safePolicy,
      ...(result.plainToken ? { orgToken: result.plainToken } : {}),
    },
    { status: current ? 200 : 201 }
  );
}
