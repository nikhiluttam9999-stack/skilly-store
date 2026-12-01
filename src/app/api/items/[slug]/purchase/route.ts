import { NextRequest, NextResponse } from "next/server";
import { recordPurchase } from "@/lib/db";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const body = await req.json().catch(() => ({}));
  const result = recordPurchase(slug, String(body.email || "dev@agentstore.local"));
  if (!result) {
    return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  }
  return NextResponse.json(result, { status: 201 });
}
