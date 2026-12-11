import { NextRequest, NextResponse } from "next/server";
import {
  isAllowedRedirectUri,
  sealAuthCode,
  sealConsentRequest,
  unsealConsentRequest,
} from "@/lib/mcp-oauth";

function escapeHtml(str: string): string {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const responseType = sp.get("response_type") || "";
  const clientId = (sp.get("client_id") || "").trim();
  const redirectUri = (sp.get("redirect_uri") || "").trim();
  const state = (sp.get("state") || "").trim();
  const codeChallenge = (sp.get("code_challenge") || "").trim();
  const codeChallengeMethod = sp.get("code_challenge_method") || "";
  const scope = (sp.get("scope") || "catalog:read audit:run").trim();

  if (!redirectUri || !isAllowedRedirectUri(redirectUri)) {
    return NextResponse.json(
      { error: "invalid_request", error_description: "Invalid or unsupported redirect_uri." },
      { status: 400 }
    );
  }
  if (responseType !== "code" || !clientId || !codeChallenge || codeChallengeMethod !== "S256") {
    const errUrl = new URL(redirectUri);
    errUrl.searchParams.set("error", "invalid_request");
    if (state) errUrl.searchParams.set("state", state);
    return NextResponse.redirect(errUrl);
  }

  const consentToken = sealConsentRequest({
    clientId,
    redirectUri,
    state,
    codeChallenge,
    scope,
  });

  const redirectHost = (() => {
    try {
      return new URL(redirectUri).host || redirectUri;
    } catch {
      return redirectUri;
    }
  })();

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Authorize Skilly Store MCP</title>
  <style>
    body { margin:0; font-family: system-ui, -apple-system, sans-serif; background:#090b10; color:#e2e8f0; display:flex; align-items:center; justify-content:center; min-height:100vh; padding:16px; }
    .card { max-width:460px; width:100%; background:#111622; border:1px solid #1e293b; border-radius:20px; padding:28px; box-shadow:0 20px 50px rgba(0,0,0,.5); }
    h1 { margin:0 0 8px; font-size:20px; color:#fff; }
    p { font-size:13px; line-height:1.55; color:#94a3b8; }
    .box { background:#0b0f17; border:1px solid #1e293b; border-radius:12px; padding:12px 14px; margin:16px 0; font-size:12px; }
    .row { display:flex; justify-content:space-between; margin:6px 0; gap:8px; }
    .label { color:#64748b; }
    .val { color:#34d399; font-family:monospace; word-break:break-all; }
    .actions { display:flex; gap:10px; margin-top:20px; }
    button { flex:1; padding:11px 16px; border-radius:12px; font-weight:600; font-size:13px; cursor:pointer; border:none; }
    .allow { background:#10b981; color:#022c22; }
    .allow:hover { background:#34d399; }
    .deny { background:#1e293b; color:#cbd5e1; }
  </style>
</head>
<body>
  <main class="card">
    <h1>Connect Skilly Store MCP</h1>
    <p>An external AI client is requesting read-only access to Skilly Store’s public extension catalog, public GitHub scanner, and Starter Packs.</p>
    <div class="box">
      <div class="row"><span class="label">Client Host</span><span class="val">${escapeHtml(redirectHost)}</span></div>
      <div class="row"><span class="label">Client ID</span><span class="val">${escapeHtml(clientId)}</span></div>
      <div class="row"><span class="label">Scopes</span><span class="val">${escapeHtml(scope)}</span></div>
      <div class="row"><span class="label">Private Access</span><span class="val">None (Read-Only Public Tools)</span></div>
    </div>
    <form method="POST" action="/api/oauth/authorize">
      <input type="hidden" name="consent_token" value="${escapeHtml(consentToken)}" />
      <div class="actions">
        <button class="deny" type="submit" name="decision" value="deny">Cancel</button>
        <button class="allow" type="submit" name="decision" value="allow">Approve &amp; Connect</button>
      </div>
    </form>
  </main>
</body>
</html>`;

  return new NextResponse(html, {
    status: 200,
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}

export async function POST(req: NextRequest) {
  const form = await req.formData().catch(() => null);
  const consentToken = String(form?.get("consent_token") || "");
  const decision = String(form?.get("decision") || "deny");

  const reqData = unsealConsentRequest(consentToken);
  if (!reqData || !isAllowedRedirectUri(reqData.redirectUri)) {
    return NextResponse.json(
      { error: "invalid_grant", error_description: "Authorization session expired." },
      { status: 400 }
    );
  }

  const target = new URL(reqData.redirectUri);
  if (decision !== "allow") {
    target.searchParams.set("error", "access_denied");
    if (reqData.state) target.searchParams.set("state", reqData.state);
    return NextResponse.redirect(target, 302);
  }

  const code = sealAuthCode({
    clientId: reqData.clientId,
    redirectUri: reqData.redirectUri,
    codeChallenge: reqData.codeChallenge,
    scope: reqData.scope,
  });

  target.searchParams.set("code", code);
  if (reqData.state) target.searchParams.set("state", reqData.state);
  return NextResponse.redirect(target, 302);
}
