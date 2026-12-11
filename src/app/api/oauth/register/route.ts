import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getClientIp } from "@/lib/auth";
import { isAllowedRedirectUri, OAUTH_CORS_HEADERS } from "@/lib/mcp-oauth";
import { checkAuthRateLimit } from "@/lib/user-store";

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: OAUTH_CORS_HEADERS });
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const limit = await checkAuthRateLimit(`oauth-reg:${ip}`, 20, 3600);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "too_many_requests", error_description: "Registration rate limit reached." },
      { status: 429, headers: OAUTH_CORS_HEADERS }
    );
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { error: "invalid_client_metadata" },
      { status: 400, headers: OAUTH_CORS_HEADERS }
    );
  }

  const redirectUris = Array.isArray(body.redirect_uris)
    ? body.redirect_uris.map((u: unknown) => String(u).trim()).filter(Boolean)
    : [];

  if (redirectUris.length === 0 || !redirectUris.every(isAllowedRedirectUri)) {
    return NextResponse.json(
      {
        error: "invalid_redirect_uri",
        error_description: "Provide at least one valid https, localhost, or editor deep-link redirect_uri.",
      },
      { status: 400, headers: OAUTH_CORS_HEADERS }
    );
  }

  const clientName = String(body.client_name || "MCP Client").slice(0, 80);
  const clientId = `mcp_cli_${crypto
    .createHash("sha256")
    .update(`${clientName}:${redirectUris.join(",")}`)
    .digest("hex")
    .slice(0, 20)}`;

  return NextResponse.json(
    {
      client_id: clientId,
      client_name: clientName,
      redirect_uris: redirectUris,
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
      client_id_issued_at: Math.floor(Date.now() / 1000),
    },
    { status: 201, headers: OAUTH_CORS_HEADERS }
  );
}
