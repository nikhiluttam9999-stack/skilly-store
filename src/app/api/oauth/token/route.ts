import { NextRequest, NextResponse } from "next/server";
import {
  issueOAuthTokens,
  OAUTH_CORS_HEADERS,
  unsealAuthCode,
  verifyMcpRefreshToken,
  verifyPkceS256,
} from "@/lib/mcp-oauth";

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: OAUTH_CORS_HEADERS });
}

async function parseTokenBody(req: NextRequest): Promise<Record<string, string>> {
  const ct = req.headers.get("content-type") || "";
  if (ct.includes("application/json")) {
    const j = await req.json().catch(() => ({}));
    const out: Record<string, string> = {};
    if (j && typeof j === "object") {
      for (const [k, v] of Object.entries(j)) out[k] = String(v ?? "");
    }
    return out;
  }
  const text = await req.text().catch(() => "");
  const params = new URLSearchParams(text);
  const out: Record<string, string> = {};
  for (const [k, v] of params.entries()) out[k] = v;
  return out;
}

export async function POST(req: NextRequest) {
  const body = await parseTokenBody(req);
  const grantType = body.grant_type || "";

  if (grantType === "authorization_code") {
    const code = body.code || "";
    const clientId = body.client_id || "";
    const redirectUri = body.redirect_uri || "";
    const codeVerifier = body.code_verifier || "";

    const sealed = unsealAuthCode(code);
    if (!sealed || sealed.clientId !== clientId || sealed.redirectUri !== redirectUri) {
      return NextResponse.json(
        { error: "invalid_grant", error_description: "Invalid or expired authorization code." },
        { status: 400, headers: OAUTH_CORS_HEADERS }
      );
    }

    if (!verifyPkceS256(codeVerifier, sealed.codeChallenge)) {
      return NextResponse.json(
        { error: "invalid_grant", error_description: "PKCE code_verifier verification failed." },
        { status: 400, headers: OAUTH_CORS_HEADERS }
      );
    }

    return NextResponse.json(
      issueOAuthTokens({ clientId: sealed.clientId, scope: sealed.scope }),
      { headers: { ...OAUTH_CORS_HEADERS, "Cache-Control": "no-store" } }
    );
  }

  if (grantType === "refresh_token") {
    const refreshToken = body.refresh_token || "";
    const payload = verifyMcpRefreshToken(refreshToken);
    if (!payload) {
      return NextResponse.json(
        { error: "invalid_grant", error_description: "Invalid or expired refresh token." },
        { status: 400, headers: OAUTH_CORS_HEADERS }
      );
    }
    return NextResponse.json(
      issueOAuthTokens({ clientId: payload.clientId, scope: payload.scope }),
      { headers: { ...OAUTH_CORS_HEADERS, "Cache-Control": "no-store" } }
    );
  }

  return NextResponse.json(
    { error: "unsupported_grant_type" },
    { status: 400, headers: OAUTH_CORS_HEADERS }
  );
}
