import { NextRequest, NextResponse } from "next/server";
import {
  findSkillListingForWellKnownParam,
  renderWellKnownSkillMd,
} from "@/lib/well-known-skills";

export const revalidate = 3600;

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const found = await findSkillListingForWellKnownParam(slug);
  if (!found) {
    return NextResponse.json({ error: "Skill not found" }, { status: 404 });
  }

  const body = renderWellKnownSkillMd(found.listing, found.normalizedName);
  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
