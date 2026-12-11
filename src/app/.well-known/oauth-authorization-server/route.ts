import { NextRequest, NextResponse } from "next/server";
import { buildAuthorizationServerMetadata, OAUTH_CORS_HEADERS } from "@/lib/mcp-oauth";
import { SITE_URL } from "@/lib/seo";

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: OAUTH_CORS_HEADERS });
}

export async function GET(req: NextRequest) {
  const origin = req.nextUrl?.origin || SITE_URL;
  return NextResponse.json(buildAuthorizationServerMetadata(origin), {
    headers: {
      ...OAUTH_CORS_HEADERS,
      "Cache-Control": "public, max-age=300",
    },
  });
}
