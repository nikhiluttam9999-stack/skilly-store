import { NextRequest, NextResponse } from "next/server";
import { getClientIp, getSessionUser } from "@/lib/auth";
import { addReview, getListingBySlug } from "@/lib/db";
import { getCustomListingBySlugPersistent } from "@/lib/monetization";
import { addPersistentReview, getPersistentReviews } from "@/lib/store-redis-ext";
import { checkAuthRateLimit } from "@/lib/user-store";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to submit a verified review." },
      { status: 401 }
    );
  }

  const ip = getClientIp(req);
  const limit = await checkAuthRateLimit(`review:${ip}:${user.email}`, 5, 600);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Rate limit reached. Try again in ${limit.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  const { slug } = await context.params;
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const comment = String(body.comment || "").trim();
  if (comment.length < 5 || comment.length > 1000) {
    return NextResponse.json(
      { error: "Review comment must be between 5 and 1000 characters." },
      { status: 400 }
    );
  }

  const rawRating = Number(body.rating);
  if (!Number.isFinite(rawRating) || rawRating < 1 || rawRating > 5) {
    return NextResponse.json(
      { error: "Rating must be an integer between 1 and 5." },
      { status: 400 }
    );
  }
  const cleanRating = Math.round(rawRating);

  const localRes = getListingBySlug(slug);
  const custom = localRes.listing ? null : await getCustomListingBySlugPersistent(slug);
  const target = localRes.listing || custom;
  if (!target) {
    return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  }

  const authorName = String(body.authorName || user.name || "Developer").trim().slice(0, 60);
  const localAdded = addReview(slug, authorName, cleanRating, comment);
  const review = localAdded?.review || {
    id: `rev-${Date.now()}`,
    listingId: target.id,
    authorName,
    rating: cleanRating,
    comment,
    createdAt: new Date().toISOString(),
  };

  await addPersistentReview(slug, review);
  const persistedReviews = await getPersistentReviews(slug);
  const mergedReviews =
    persistedReviews.length > 0 ? persistedReviews : localAdded ? [localAdded.review] : [review];
  const ratingCount = mergedReviews.length;
  const ratingAvg = Number(
    (mergedReviews.reduce((acc, r) => acc + r.rating, 0) / ratingCount).toFixed(1)
  );

  return NextResponse.json(
    {
      review,
      listing: {
        ...target,
        ratingCount,
        ratingAvg,
      },
    },
    { status: 201 }
  );
}
