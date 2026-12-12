import { NextRequest, NextResponse } from "next/server";
import { getClientIp } from "@/lib/auth";
import { getAllListings, getListingBySlug } from "@/lib/db";
import { fetchAuthenticDocsFromGitHubUrl, parseGitHubSlug } from "@/lib/github";
import {
  getCustomListingBySlugPersistent,
  listCustomListingsPersistent,
} from "@/lib/monetization";
import { getPackBySlug, PACKS } from "@/lib/packs";
import { verifyMcpAccessToken } from "@/lib/mcp-oauth";
import { scanExtensionContent } from "@/lib/security-scanner";
import { GITHUB_REPO_URL, NPM_PACKAGE_URL, SITE_URL } from "@/lib/seo";
import {
  computeContentSha256,
  listBlockedKeys,
} from "@/lib/store-redis-ext";
import { checkAuthRateLimit } from "@/lib/user-store";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, Mcp-Session-Id, Mcp-Protocol-Version",
  "Access-Control-Expose-Headers": "Mcp-Session-Id",
};

const SUPPORTED_PROTOCOL_VERSIONS = new Set([
  "2024-11-05",
  "2025-03-26",
  "2025-06-18",
]);

const MCP_TOOLS = [
  {
    name: "search_extensions",
    description:
      "Search Skilly Store's 2,732+ security-scanned AI Skills (SKILL.md), MCP servers, plugins, and IDE rules by keyword, type, agent target, or Trust Grade.",
    annotations: {
      title: "Search Skilly Store Catalog",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "Search keyword, tool name, or capability (e.g. github, playwright, resume)",
        },
        itemType: {
          type: "string",
          enum: ["skill", "mcp", "plugin", "artifact"],
          description: "Optional extension format filter",
        },
        agent: {
          type: "string",
          description: "Optional AI client filter (Antigravity, Claude Code, Cursor, Gemini CLI, Codex, Windsurf)",
        },
        minGrade: {
          type: "string",
          enum: ["A+", "A", "B"],
          description: "Optional minimum security Trust Grade",
        },
        limit: {
          type: "number",
          description: "Max results (1-20, default 8)",
        },
      },
      required: ["query"],
    },
  },
  {
    name: "inspect_extension",
    description:
      "Inspect full documentation (SKILL.md/README), Scanner v2 security flags, contentSha256 digest, license, and install commands for a Skilly Store slug.",
    annotations: {
      title: "Inspect Extension & Security Report",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      properties: {
        slug: {
          type: "string",
          description: "Exact extension slug (e.g. superpowers-engineering-skill)",
        },
      },
      required: ["slug"],
    },
  },
  {
    name: "audit_skill_content",
    description:
      "Run Skilly Scanner v2 static & prompt-injection analysis on SKILL.md, README, or package.json text before using it.",
    annotations: {
      title: "Audit SKILL.md / Manifest Content",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      properties: {
        content: {
          type: "string",
          description: "Markdown or manifest text to audit",
        },
        filename: {
          type: "string",
          description: "Filename hint (e.g. SKILL.md, package.json, mcp.json)",
        },
      },
      required: ["content"],
    },
  },
  {
    name: "fetch_public_github_repo",
    description:
      "Fetch SKILL.md or README documentation from any public GitHub repository and audit it with Scanner v2 without needing a user GitHub PAT. Public repos only; private repos require the user's own GitHub Connector/PAT.",
    annotations: {
      title: "Fetch & Audit Public GitHub Repo",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      properties: {
        githubUrl: {
          type: "string",
          description: "Public GitHub repo URL or owner/repo shorthand",
        },
      },
      required: ["githubUrl"],
    },
  },
  {
    name: "get_starter_pack",
    description:
      "List audited A+ Starter Packs or fetch full extension details and 1-command install steps for a specific packSlug.",
    annotations: {
      title: "Get Audited Starter Packs",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      properties: {
        packSlug: {
          type: "string",
          description: "Optional starter pack slug (omit to list all curated packs)",
        },
      },
    },
  },
];

const GRADE_RANK: Record<string, number> = { "A+": 4, A: 3, B: 2, C: 1 };

interface JsonRpcReq {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
}

function textResult(data: unknown, isError = false) {
  return {
    content: [
      {
        type: "text",
        text: typeof data === "string" ? data : JSON.stringify(data, null, 2),
      },
    ],
    ...(isError ? { isError: true } : {}),
  };
}

async function executeTool(
  name: string,
  args: Record<string, unknown>
): Promise<ReturnType<typeof textResult>> {
  if (name === "search_extensions") {
    const q = String(args.query || "").trim().toLowerCase();
    if (!q) return textResult({ error: "query is required" }, true);
    const itemType = args.itemType ? String(args.itemType) : null;
    const agent = args.agent ? String(args.agent).toLowerCase() : null;
    const minGrade = args.minGrade ? String(args.minGrade) : null;
    const minRank = minGrade ? GRADE_RANK[minGrade] || 0 : 0;
    const limit = Math.min(20, Math.max(1, Number(args.limit) || 8));

    const [custom, blocked] = await Promise.all([
      listCustomListingsPersistent(),
      listBlockedKeys(),
    ]);
    const base = getAllListings();
    const seen = new Set(base.map((b) => b.slug));
    const matches = [...custom.filter((c) => !seen.has(c.slug)), ...base]
      .filter((l) => {
        if (blocked.has(`slug:${l.slug.toLowerCase()}`)) return false;
        if (
          l.githubUrl &&
          blocked.has(`repo:${l.githubUrl.trim().toLowerCase().replace(/\/+$/, "")}`)
        ) {
          return false;
        }
        if (itemType && l.itemType !== itemType) return false;
        if (
          agent &&
          !l.compatibleAgents.some((a) => a.toLowerCase().includes(agent))
        ) {
          return false;
        }
        if (minRank && (GRADE_RANK[l.trustGrade] || 0) < minRank) return false;
        return (
          l.slug.toLowerCase().includes(q) ||
          l.name.toLowerCase().includes(q) ||
          l.tagline.toLowerCase().includes(q) ||
          l.category.toLowerCase().includes(q) ||
          l.tags.some((t) => t.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => b.githubStars - a.githubStars || b.installCount - a.installCount)
      .slice(0, limit)
      .map((l) => ({
        slug: l.slug,
        name: l.name,
        itemType: l.itemType,
        category: l.category,
        trustGrade: l.trustGrade,
        trustScore: l.trustScore,
        githubStars: l.githubStars,
        compatibleAgents: l.compatibleAgents,
        tagline: l.tagline,
        url: `${SITE_URL}/items/${encodeURIComponent(l.slug)}`,
        cli: `npx skilly-store install ${l.slug}`,
      }));

    return textResult({ totalReturned: matches.length, extensions: matches });
  }

  if (name === "inspect_extension") {
    const slug = String(args.slug || "").trim();
    if (!slug) return textResult({ error: "slug is required" }, true);
    const local = getListingBySlug(slug).listing;
    const listing = local || (await getCustomListingBySlugPersistent(slug));
    const blocked = await listBlockedKeys();
    if (
      !listing ||
      blocked.has(`slug:${listing.slug.toLowerCase()}`) ||
      (listing.githubUrl &&
        blocked.has(`repo:${listing.githubUrl.trim().toLowerCase().replace(/\/+$/, "")}`))
    ) {
      return textResult({ error: `Extension "${slug}" not found.` }, true);
    }

    const contentSha256 = computeContentSha256({
      slug: listing.slug,
      githubUrl: listing.githubUrl,
      readmeMarkdown: listing.readmeMarkdown,
      trustScore: listing.trustScore,
    });

    return textResult({
      slug: listing.slug,
      name: listing.name,
      itemType: listing.itemType,
      category: listing.category,
      license: listing.license,
      githubUrl: listing.githubUrl,
      githubStars: listing.githubStars,
      trustScore: listing.trustScore,
      trustGrade: listing.trustGrade,
      securityFlags: listing.securityFlags,
      contentSha256,
      compatibleAgents: listing.compatibleAgents,
      installCommands: listing.installCommands,
      url: `${SITE_URL}/items/${encodeURIComponent(listing.slug)}`,
      readmeMarkdown: (listing.readmeMarkdown || "").slice(0, 8000),
    });
  }

  if (name === "audit_skill_content") {
    const content = String(args.content || "");
    if (!content.trim()) {
      return textResult({ error: "content must be non-empty" }, true);
    }
    const filename = String(args.filename || "SKILL.md").slice(0, 80);
    const scan = scanExtensionContent({
      files: [{ path: filename, content: content.slice(0, 60000) }],
      auditDepth: "manifest-scan",
    });
    return textResult({
      filename,
      trustScore: scan.trustScore,
      trustGrade: scan.trustGrade,
      auditDepth: scan.auditDepth,
      securityFlags: scan.securityFlags,
    });
  }

  if (name === "fetch_public_github_repo") {
    const input = String(args.githubUrl || "").trim();
    const parsed = parseGitHubSlug(input);
    if (!parsed) {
      return textResult(
        { error: "Provide a valid public GitHub URL or owner/repo shorthand." },
        true
      );
    }
    const cleanUrl = `https://github.com/${parsed.owner}/${parsed.repo}`;
    const docs = await fetchAuthenticDocsFromGitHubUrl(cleanUrl, "skill");
    if (!docs) {
      return textResult(
        {
          githubUrl: cleanUrl,
          accessible: false,
          note: "No readable SKILL.md or README.md found on public main/master branches. Note: private GitHub repositories require connecting GitHub's official OAuth Connector or a personal PAT.",
        },
        true
      );
    }
    const scan = scanExtensionContent({
      files: [{ path: "SKILL.md", content: docs }],
      auditDepth: "manifest-scan",
    });
    return textResult({
      githubUrl: cleanUrl,
      accessible: true,
      trustScore: scan.trustScore,
      trustGrade: scan.trustGrade,
      securityFlags: scan.securityFlags,
      docsPreview: docs.slice(0, 8000),
    });
  }

  if (name === "get_starter_pack") {
    const packSlug = args.packSlug ? String(args.packSlug).trim() : "";
    if (!packSlug) {
      return textResult({
        packs: PACKS.map((p) => ({
          slug: p.slug,
          name: p.name,
          tagline: p.tagline,
          targetAgent: p.targetAgent,
          count: p.slugs.length,
          url: `${SITE_URL}/packs/${encodeURIComponent(p.slug)}`,
        })),
      });
    }
    const pack = getPackBySlug(packSlug);
    if (!pack) {
      return textResult({ error: `Starter pack "${packSlug}" not found.` }, true);
    }
    const items = pack.slugs
      .map((s) => getListingBySlug(s).listing)
      .filter((x): x is NonNullable<typeof x> => Boolean(x))
      .map((l) => ({
        slug: l.slug,
        name: l.name,
        trustGrade: l.trustGrade,
        cli: `npx skilly-store install ${l.slug} --agent ${pack.cliAgentFlag}`,
      }));
    return textResult({
      slug: pack.slug,
      name: pack.name,
      description: pack.description,
      targetAgent: pack.targetAgent,
      installAllCommand: items.map((i) => i.cli).join(" && "),
      items,
    });
  }

  return textResult({ error: `Unknown tool: ${name}` }, true);
}

async function handleJsonRpc(msg: JsonRpcReq, ip: string) {
  const { id, method, params } = msg;
  const isNotification = id === undefined;

  if (method === "initialize") {
    const requestedVersion =
      typeof params?.protocolVersion === "string" ? params.protocolVersion : "2025-03-26";
    const protocolVersion = SUPPORTED_PROTOCOL_VERSIONS.has(requestedVersion)
      ? requestedVersion
      : "2025-03-26";
    return {
      jsonrpc: "2.0",
      id: id ?? null,
      result: {
        protocolVersion,
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: "skilly-store-mcp", version: "1.0.0" },
        instructions:
          "Use search_extensions, inspect_extension, audit_skill_content, fetch_public_github_repo, and get_starter_pack to discover and verify AI agent extensions on Skilly Store. Private GitHub repos require connecting GitHub's official Connector/PAT.",
      },
    };
  }

  if (method === "notifications/initialized" || method === "notifications/cancelled") {
    return null;
  }

  if (method === "ping") {
    return isNotification ? null : { jsonrpc: "2.0", id, result: {} };
  }

  if (method === "tools/list") {
    return { jsonrpc: "2.0", id: id ?? null, result: { tools: MCP_TOOLS } };
  }

  if (method === "prompts/list") {
    return { jsonrpc: "2.0", id: id ?? null, result: { prompts: [] } };
  }

  if (method === "resources/list") {
    return { jsonrpc: "2.0", id: id ?? null, result: { resources: [] } };
  }

  if (method === "tools/call") {
    const limit = await checkAuthRateLimit(`mcp-call:${ip}`, 60, 60);
    if (!limit.allowed) {
      return {
        jsonrpc: "2.0",
        id: id ?? null,
        result: textResult(
          { error: `Rate limit exceeded. Retry in ${limit.retryAfterSec}s.` },
          true
        ),
      };
    }
    const toolName = typeof params?.name === "string" ? params.name : "";
    const toolArgs =
      params?.arguments && typeof params.arguments === "object"
        ? (params.arguments as Record<string, unknown>)
        : {};
    const result = await executeTool(toolName, toolArgs);
    return { jsonrpc: "2.0", id: id ?? null, result };
  }

  if (isNotification) return null;
  return {
    jsonrpc: "2.0",
    id: id ?? null,
    error: { code: -32601, message: `Method not found: ${String(method)}` },
  };
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function DELETE() {
  return NextResponse.json(
    { error: "Session termination is not used by this stateless MCP endpoint." },
    { status: 405, headers: { ...CORS_HEADERS, Allow: "POST, OPTIONS" } }
  );
}

export async function GET(req: NextRequest) {
  // Per MCP Streamable HTTP spec, stateless servers without server-initiated SSE
  // MUST return 405 Method Not Allowed when clients probe with Accept: text/event-stream.
  // Returning 200 application/json here causes StreamableHTTPClientTransport to throw on
  // content-type mismatch and spin in a tight reconnect loop across thousands of clients.
  const accept = (req.headers.get("accept") || "").toLowerCase();
  if (accept.includes("text/event-stream") && !accept.includes("text/html")) {
    return new NextResponse(null, {
      status: 405,
      headers: {
        ...CORS_HEADERS,
        Allow: "POST, OPTIONS",
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
        Vary: "Accept",
      },
    });
  }

  return NextResponse.json(
    {
      name: "skilly-store-mcp",
      version: "1.0.0",
      transport: "streamable-http",
      endpoint: `${SITE_URL}/api/mcp`,
      publisher: {
        name: "Skilly Store (LUPIX AI)",
        website: SITE_URL,
        docsUrl: `${SITE_URL}/mcp`,
        privacyPolicyUrl: `${SITE_URL}/privacy`,
        termsUrl: `${SITE_URL}/terms`,
        companyUrl: `${SITE_URL}/company`,
        supportEmail: "hello@lupixai.com",
        githubRepo: GITHUB_REPO_URL,
        npmPackage: NPM_PACKAGE_URL,
      },
      security: {
        readOnlyPublicTools: true,
        authRequired: false,
        oauth21Supported: true,
        oauthEnforcedEndpoint: `${SITE_URL}/api/mcp?oauth=required`,
        oauthAuthorizationServer: `${SITE_URL}/.well-known/oauth-authorization-server`,
        oauthProtectedResource: `${SITE_URL}/.well-known/oauth-protected-resource`,
        collectsUserTokensOrPrivateRepos: false,
        scannerMethodology: {
          engine: "Skilly Scanner v2 (open-source deterministic static analyzer)",
          sourceUrl: `${GITHUB_REPO_URL}/blob/main/src/lib/security-scanner.ts`,
          checksCount: 12,
          checks: [
            "Remote Pipe-to-Shell Installer (curl/wget/iwr piped to sh/bash/iex)",
            "Broad Destructive Filesystem Command (rm -rf /~, Remove-Item -Recurse -Force)",
            "Obfuscated Encoded Payload Execution (base64/atob near eval/exec/shell)",
            "Prompt Injection Override Directive (instruction/system-prompt hijacking in markdown)",
            "Sensitive Credential Path Access (~/.ssh, AWS credentials, ~/.npmrc, /etc/shadow, keychain)",
            "Hidden Markdown HTML Comment (>=40 chars concealed comment review)",
            "Invisible Zero-Width Unicode Characters (prompt steganography detection)",
            "Direct IP or Ephemeral Exfiltration Endpoint (hardcoded IP, webhook.site, requestbin, ngrok)",
            "Dynamic Code Evaluation (eval, new Function)",
            "Local OS Shell Execution (child_process, subprocess, os.system)",
            "npm Lifecycle Install Hook (preinstall/postinstall scripts)",
            "Environment Variable Access (process.env, os.environ, .env)",
          ],
          trustGrades: "Scores start at 100 and deduct rule penalties (A+ >= 95, A >= 80, B >= 60, C < 60). Static scan complements—does not replace—manual code review before granting shell or credential access.",
        },
      },
      connect: {
        claudeCode: `claude mcp add --transport http skilly-store ${SITE_URL}/api/mcp`,
        claudeCodePluginMarketplace: "/plugin marketplace add nikhiluttam9999-stack/skilly-store",
        claudeWeb: "Claude Settings -> Connectors -> Add custom connector -> paste endpoint URL (or ?oauth=required for OAuth PKCE)",
      },
      tools: MCP_TOOLS.map((t) => ({
        name: t.name,
        description: t.description,
        annotations: t.annotations,
      })),
    },
    {
      headers: {
        ...CORS_HEADERS,
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
        Vary: "Accept",
      },
    }
  );
}

export async function POST(req: NextRequest) {
  const oauthMode = req.nextUrl.searchParams.get("oauth") === "required";
  const authHeader = req.headers.get("authorization") || "";
  if (oauthMode || authHeader.startsWith("Bearer ")) {
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    const verified = token ? verifyMcpAccessToken(token) : null;
    if (!verified) {
      const origin = req.nextUrl?.origin || SITE_URL;
      return NextResponse.json(
        {
          jsonrpc: "2.0",
          id: null,
          error: { code: -32001, message: "Unauthorized: valid OAuth 2.1 Bearer token required" },
        },
        {
          status: 401,
          headers: {
            ...CORS_HEADERS,
            "WWW-Authenticate": `Bearer resource_metadata="${origin}/.well-known/oauth-protected-resource", scope="catalog:read audit:run"`,
          },
        }
      );
    }
  }

  const ip = getClientIp(req);
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  if (Array.isArray(body)) {
    const responses = (
      await Promise.all(
        body.slice(0, 10).map((item) => handleJsonRpc(item as JsonRpcReq, ip))
      )
    ).filter((r) => r !== null);
    if (responses.length === 0) {
      return new NextResponse(null, { status: 202, headers: CORS_HEADERS });
    }
    return NextResponse.json(responses, { headers: CORS_HEADERS });
  }

  const res = await handleJsonRpc(body as JsonRpcReq, ip);
  if (res === null) {
    return new NextResponse(null, { status: 202, headers: CORS_HEADERS });
  }
  return NextResponse.json(res, { headers: CORS_HEADERS });
}
