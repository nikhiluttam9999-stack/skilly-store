import { NextResponse } from "next/server";
import { buildDiscoveryIndex } from "@/lib/well-known-skills";

export const revalidate = 3600;

export async function GET() {
  const payload = await buildDiscoveryIndex("/.well-known/skills");
  return NextResponse.json(payload, {
    status: 200,
    headers: {
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
