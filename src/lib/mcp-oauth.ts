import crypto from "crypto";
import { decryptAtRest, encryptAtRest } from "./auth";
import { SITE_URL } from "./seo";

export const OAUTH_CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

const CODE_TTL_MS = 5 * 60 * 1000;
const ACCESS_TTL_SEC = 3600;
const REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const CONSENT_TTL_MS = 10 * 60 * 1000;

export interface OAuthConsentPayload {
  clientId: string;
  redirectUri: string;
  state: string;
  codeChallenge: string;
  scope: string;
  exp: number;
}

export interface OAuthAuthCodePayload {
  clientId: string;
  redirectUri: string;
  codeChallenge: string;
  scope: string;
  exp: number;
}

export interface OAuthAccessTokenPayload {
  sub: string;
  clientId: string;
  scope: string;
  kind: "access" | "refresh";
  exp: number;
}

export function isAllowedRedirectUri(raw: string): boolean {
  try {
    const u = new URL(raw);
    if (u.protocol === "https:") return true;
    if (
      u.protocol === "http:" &&
      (u.hostname === "localhost" || u.hostname === "127.0.0.1" || u.hostname === "[::1]")
    ) {
      return true;
    }
    if (
      u.protocol === "cursor:" ||
      u.protocol === "vscode:" ||
      u.protocol === "vscode-insiders:"
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function buildProtectedResourceMetadata(origin = SITE_URL) {
  const base = origin.replace(/\/+$/, "");
  return {
    resource: `${base}/api/mcp`,
    authorization_servers: [base],
    bearer_methods_supported: ["header"],
    scopes_supported: ["catalog:read", "audit:run"],
    resource_documentation: `${base}/mcp`,
  };
}

export function buildAuthorizationServerMetadata(origin = SITE_URL) {
  const base = origin.replace(/\/+$/, "");
  return {
    issuer: base,
    authorization_endpoint: `${base}/api/oauth/authorize`,
    token_endpoint: `${base}/api/oauth/token`,
    registration_endpoint: `${base}/api/oauth/register`,
    scopes_supported: ["catalog:read", "audit:run"],
    response_types_supported: ["code"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    token_endpoint_auth_methods_supported: ["none", "client_secret_post"],
    code_challenge_methods_supported: ["S256"],
    service_documentation: `${base}/mcp`,
  };
}

export function sealConsentRequest(
  payload: Omit<OAuthConsentPayload, "exp">
): string {
  return encryptAtRest(
    { ...payload, exp: Date.now() + CONSENT_TTL_MS },
    "mcp-oauth-consent"
  );
}

export function unsealConsentRequest(token: string): OAuthConsentPayload | null {
  const data = decryptAtRest<OAuthConsentPayload>(token, "mcp-oauth-consent");
  if (!data || Date.now() > data.exp) return null;
  return data;
}

export function sealAuthCode(payload: Omit<OAuthAuthCodePayload, "exp">): string {
  return encryptAtRest(
    { ...payload, exp: Date.now() + CODE_TTL_MS },
    "mcp-oauth-code"
  );
}

export function unsealAuthCode(code: string): OAuthAuthCodePayload | null {
  const data = decryptAtRest<OAuthAuthCodePayload>(code, "mcp-oauth-code");
  if (!data || Date.now() > data.exp) return null;
  return data;
}

export function verifyPkceS256(verifier: string, challenge: string): boolean {
  if (!/^[A-Za-z0-9\-._~]{43,128}$/.test(verifier) || !challenge) {
    return false;
  }
  const expected = crypto
    .createHash("sha256")
    .update(verifier, "ascii")
    .digest("base64url");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(challenge, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function issueOAuthTokens(opts: {
  clientId: string;
  scope: string;
}): {
  access_token: string;
  refresh_token: string;
  token_type: "Bearer";
  expires_in: number;
  scope: string;
} {
  const sub = `mcp-${crypto.createHash("sha256").update(opts.clientId).digest("hex").slice(0, 12)}`;
  const accessPayload: OAuthAccessTokenPayload = {
    sub,
    clientId: opts.clientId,
    scope: opts.scope,
    kind: "access",
    exp: Date.now() + ACCESS_TTL_SEC * 1000,
  };
  const refreshPayload: OAuthAccessTokenPayload = {
    sub,
    clientId: opts.clientId,
    scope: opts.scope,
    kind: "refresh",
    exp: Date.now() + REFRESH_TTL_MS,
  };
  return {
    access_token: encryptAtRest(accessPayload, "mcp-oauth-token"),
    refresh_token: encryptAtRest(refreshPayload, "mcp-oauth-refresh"),
    token_type: "Bearer",
    expires_in: ACCESS_TTL_SEC,
    scope: opts.scope,
  };
}

export function verifyMcpAccessToken(token: string): OAuthAccessTokenPayload | null {
  const data = decryptAtRest<OAuthAccessTokenPayload>(token, "mcp-oauth-token");
  if (!data || data.kind !== "access" || Date.now() > data.exp) return null;
  return data;
}

export function verifyMcpRefreshToken(token: string): OAuthAccessTokenPayload | null {
  const data = decryptAtRest<OAuthAccessTokenPayload>(token, "mcp-oauth-refresh");
  if (!data || data.kind !== "refresh" || Date.now() > data.exp) return null;
  return data;
}
