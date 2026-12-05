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

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const data = getListingBySlug(slug);
  if (data.listing) {
    return NextResponse.json(data);
  }
  const custom = await getCustomListingBySlugPersistent(slug);
  if (!custom) {
    return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  }
  return NextResponse.json({ listing: custom, reviews: [] });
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
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { error: "Sign in required to install extensions." },
        { status: 401 }
      );
    }
    let updated = incrementInstallCount(slug);
    if (!updated) {
      const custom = await getCustomListingBySlugPersistent(slug);
      if (custom) {
        updated = { ...custom, installCount: custom.installCount + 1 };
        await saveCustomListingPersistent(updated);
      }
    }
    if (!updated) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }
    const credit = await recordQualifiedInstallCredit({
      slug: updated.slug,
      listingName: updated.name,
      actorEmail: user.email,
    });
    return NextResponse.json({ listing: updated, creatorCredited: credit.credited });
  }

  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json(
      { error: "Admin authentication required." },
      { status: user ? 403 : 401 }
    );
  }

  const updated = updateListingFlags(slug, {
    ...(typeof body.isFeatured === "boolean" ? { isFeatured: body.isFeatured } : {}),
    ...(typeof body.isVerified === "boolean" ? { isVerified: body.isVerified } : {}),
  });

  if (!updated) {
    return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  }
  return NextResponse.json({ listing: updated });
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
  const removed = deleteListing(slug);
  if (!removed) {
    return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  }
  return NextResponse.json({ deleted: true });
}
