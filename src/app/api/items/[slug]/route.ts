import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import {
  deleteListing,
  getListingBySlug,
  incrementInstallCount,
  updateListingFlags,
} from "@/lib/db";
import {
  getCustomListingBySlugPersistent,
  recordQualifiedInstallCredit,
  saveCustomListingPersistent,
} from "@/lib/monetization";
import {
  getAdminOverridePersistent,
  getPersistentInstallDelta,
  getPersistentReviews,
  incrementPersistentInstallCount,
  isListingBlockedPersistent,
  setAdminOverridePersistent,
} from "@/lib/store-redis-ext";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const data = getListingBySlug(slug);
  const custom = data.listing ? null : await getCustomListingBySlugPersistent(slug);
  const rawListing = data.listing || custom;

  if (!rawListing) {
    return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  }

  const [blocked, override, installDelta, redisReviews] = await Promise.all([
    isListingBlockedPersistent(slug, rawListing.githubUrl),
    getAdminOverridePersistent(slug),
    getPersistentInstallDelta(slug),
    getPersistentReviews(slug),
  ]);

  if (blocked || override?.deleted) {
    return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  }

  const reviews = redisReviews.length > 0 ? redisReviews : data.reviews;
  const ratingCount = reviews.length > rawListing.ratingCount ? reviews.length : rawListing.ratingCount;
  const ratingAvg =
    reviews.length > 0
      ? Number((reviews.reduce((a, r) => a + r.rating, 0) / reviews.length).toFixed(1))
      : rawListing.ratingAvg;

  const listing = {
    ...rawListing,
    ...(typeof override?.isFeatured === "boolean" ? { isFeatured: override.isFeatured } : {}),
    ...(typeof override?.isVerified === "boolean" ? { isVerified: override.isVerified } : {}),
    installCount: Math.max(rawListing.installCount, rawListing.installCount + installDelta),
    ratingCount,
    ratingAvg,
  };

  return NextResponse.json({ listing, reviews });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  if (body.action === "install") {
    const local = getListingBySlug(slug).listing;
    const custom = local ? null : await getCustomListingBySlugPersistent(slug);
    const target = local || custom;
    if (!target || (await isListingBlockedPersistent(slug, target.githubUrl))) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }

    incrementInstallCount(slug);
    const durableDelta = await incrementPersistentInstallCount(slug);
    if (custom) {
      await saveCustomListingPersistent({
        ...custom,
        installCount: custom.installCount + 1,
      });
    }

    const user = await getSessionUser();
    const credit = user
      ? await recordQualifiedInstallCredit({
          slug: target.slug,
          listingName: target.name,
          actorEmail: user.email,
        })
      : { credited: false };

    return NextResponse.json({
      listing: {
        ...target,
        installCount: Math.max(target.installCount + 1, target.installCount + durableDelta),
      },
      creatorCredited: credit.credited,
    });
  }

  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json(
      { error: "Admin authentication required." },
      { status: user ? 403 : 401 }
    );
  }

  const localUpdated = updateListingFlags(slug, {
    ...(typeof body.isFeatured === "boolean" ? { isFeatured: body.isFeatured } : {}),
    ...(typeof body.isVerified === "boolean" ? { isVerified: body.isVerified } : {}),
  });
  const custom = localUpdated ? null : await getCustomListingBySlugPersistent(slug);
  const existing = localUpdated || custom;

  if (!existing) {
    return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  }

  const overridePatch = {
    ...(typeof body.isFeatured === "boolean" ? { isFeatured: body.isFeatured } : {}),
    ...(typeof body.isVerified === "boolean" ? { isVerified: body.isVerified } : {}),
  };
  await setAdminOverridePersistent(slug, overridePatch);

  if (custom) {
    await saveCustomListingPersistent({ ...custom, ...overridePatch });
  }

  return NextResponse.json({ listing: { ...existing, ...overridePatch } });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json(
      { error: "Admin authentication required." },
      { status: user ? 403 : 401 }
    );
  }

  const { slug } = await context.params;
  const removedLocal = deleteListing(slug);
  const custom = await getCustomListingBySlugPersistent(slug);
  if (!removedLocal && !custom) {
    return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  }
  await setAdminOverridePersistent(slug, { deleted: true });
  return NextResponse.json({ deleted: true });
}
