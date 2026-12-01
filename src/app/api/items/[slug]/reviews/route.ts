import { NextRequest, NextResponse } from "next/server";
import { addReview } from "@/lib/db";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const body = await req.json();
  if (!body.comment || !String(body.comment).trim()) {
    return NextResponse.json({ error: "Review comment is required" }, { status: 400 });
  }

  const result = addReview(
    slug,
    String(body.authorName || "Developer"),
    Number(body.rating || 5),
    String(body.comment)
  );

  if (!result) {
    return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  }
  return NextResponse.json(result, { status: 201 });
}
