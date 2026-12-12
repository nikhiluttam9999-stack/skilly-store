import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { createListing, getAllListings } from "@/lib/db";
import { fetchAuthenticDocsFromGitHubUrl, parseGitHubSlug } from "@/lib/github";
import { buildVerifiedInstallCommandsMap } from "@/lib/install-commands";
import {
  listCustomListingsPersistent,
  registerSubmitClaim,
  saveCustomListingPersistent,
} from "@/lib/monetization";
import { scanExtensionContent } from "@/lib/security-scanner";
import { isListingBlockedPersistent, listBlockedKeys } from "@/lib/store-redis-ext";
import { AgentTarget, ItemType, PricingModel } from "@/lib/types";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim().toLowerCase();
  const type = searchParams.get("type") || "all";
  const agent = searchParams.get("agent") || "all";
  const pricing = searchParams.get("pricing") || "all";
  const sort = searchParams.get("sort") || "popular";
  const summaryOnly = searchParams.get("summary") === "1";
  const fullDocs = searchParams.get("full") === "1" && !summaryOnly;
  const rawLimit = searchParams.get("limit");
  const parsedLimit = rawLimit !== null ? Number(rawLimit) : NaN;
  const parsedOffset = Number(searchParams.get("offset") || "0");
  const offset = Number.isFinite(parsedOffset) && parsedOffset > 0 ? Math.floor(parsedOffset) : 0;
  // Storefront hydration calls ?summary=1 with no limit to hydrate client search; other API calls default to 100 max 500
  const limit =
    Number.isFinite(parsedLimit) && parsedLimit > 0
      ? Math.min(500, Math.floor(parsedLimit))
      : summaryOnly && rawLimit === null
        ? null
        : fullDocs
          ? 50
          : 100;

  const base = getAllListings();
  const [custom, blocked] = await Promise.all([
    listCustomListingsPersistent(),
    listBlockedKeys(),
  ]);
  const seen = new Set(base.map((b) => b.slug));
  let items = [...custom.filter((c) => !seen.has(c.slug)), ...base].filter((l) => {
    if (blocked.has(`slug:${l.slug.toLowerCase()}`)) return false;
    if (
      l.githubUrl &&
      blocked.has(`repo:${l.githubUrl.trim().toLowerCase().replace(/\/+$/, "")}`)
    ) {
      return false;
    }
    return true;
  });

  if (type !== "all") {
    items = items.filter((l) => l.itemType === type);
  }
  if (agent !== "all") {
    items = items.filter((l) => l.compatibleAgents.includes(agent as AgentTarget));
  }
  if (pricing !== "all") {
    items = items.filter((l) => l.pricingModel === pricing);
  }
  if (q) {
    items = items.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.tagline.toLowerCase().includes(q) ||
        l.description.toLowerCase().includes(q) ||
        l.authorHandle.toLowerCase().includes(q) ||
        l.tags.some((t) => t.toLowerCase().includes(q))
    );
  }

  if (sort === "popular") {
    items.sort((a, b) => b.installCount - a.installCount);
  } else if (sort === "rating") {
    items.sort((a, b) => b.ratingAvg - a.ratingAvg || b.ratingCount - a.ratingCount);
  } else if (sort === "stars") {
    items.sort((a, b) => b.githubStars - a.githubStars);
  } else if (sort === "newest") {
    items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  const total = items.length;
  const sliced = limit !== null ? items.slice(offset, offset + limit) : items;

  if (fullDocs) {
    return NextResponse.json(
      {
        items: sliced,
        total,
        limit,
        offset,
        hasMore: offset + sliced.length < total,
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600",
        },
      }
    );
  }

  const summaries = sliced.map(
    ({ readmeMarkdown: _r, securityFlags: _s, installCommands: _i, ...summary }) => {
      void _r;
      void _s;
      void _i;
      return summary;
    }
  );
  return NextResponse.json(
    {
      items: summaries,
      total,
      limit: limit ?? total,
      offset,
      hasMore: offset + summaries.length < total,
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600",
      },
    }
  );
}

const VALID_ITEM_TYPES = new Set<ItemType>(["skill", "plugin", "mcp", "artifact"]);
const VALID_AGENTS = new Set<AgentTarget>([
  "Antigravity",
  "Claude Code",
  "Cursor",
  "Gemini CLI",
  "Codex",
  "Windsurf",
]);

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { error: "Please sign in to publish an extension." },
        { status: 401 }
      );
    }
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { error: "Invalid request payload." },
        { status: 400 }
      );
    }
    if (!body.name || !body.githubUrl) {
      return NextResponse.json(
        { error: "Name and GitHub URL are required." },
        { status: 400 }
      );
    }

    const parsedGh = parseGitHubSlug(String(body.githubUrl));
    if (!parsedGh) {
      return NextResponse.json(
        {
          error:
            "A valid public GitHub repository URL is required (https://github.com/owner/repo).",
        },
        { status: 400 }
      );
    }
    const cleanGithubUrl = `https://github.com/${parsedGh.owner}/${parsedGh.repo}`;

    const itemType: ItemType = VALID_ITEM_TYPES.has(body.itemType)
      ? (body.itemType as ItemType)
      : "skill";

    const rawSlug = String(body.slug || body.name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 64);
    const slug = rawSlug || "custom-extension";

    if (await isListingBlockedPersistent(slug, cleanGithubUrl)) {
      return NextResponse.json(
        { error: "This repository has opted out or been removed via takedown." },
        { status: 403 }
      );
    }

    const remoteDocs = await fetchAuthenticDocsFromGitHubUrl(cleanGithubUrl, itemType).catch(
      () => null
    );
    const readmeText = String(
      remoteDocs || body.readmeMarkdown || `# ${body.name}\n\n${body.description || ""}`
    );
    // Only grant manifest-scan trust when docs were verified directly from GitHub; never trust caller-supplied markdown for A+
    const scan = scanExtensionContent({
      files: [{ path: itemType === "skill" ? "SKILL.md" : "README.md", content: readmeText }],
      metadataText: String(body.description || ""),
      auditDepth: remoteDocs && remoteDocs.length >= 200 ? "manifest-scan" : "metadata-only",
    });

    const pricingModel: PricingModel = "free";
    const priceUsd = 0;

    const validAgents = Array.isArray(body.compatibleAgents)
      ? body.compatibleAgents.filter((a: unknown): a is AgentTarget =>
          typeof a === "string" && VALID_AGENTS.has(a as AgentTarget)
        )
      : [];
    const compatibleAgents: AgentTarget[] =
      validAgents.length > 0
        ? validAgents
        : ["Antigravity", "Claude Code", "Cursor"];

    const verifiedCommands = buildVerifiedInstallCommandsMap({
      slug,
      itemType,
      githubUrl: cleanGithubUrl,
      compatibleAgents,
    });

    const created = createListing({
      slug,
      name: String(body.name).trim().slice(0, 80),
      tagline: String(body.tagline || body.description || "").slice(0, 120),
      description: String(body.description || body.tagline || "").slice(0, 2000),
      itemType,
      category: String(body.category || "Workflows & Productivity").slice(0, 64),
      tags: Array.isArray(body.tags)
        ? body.tags.map((t: unknown) => String(t).trim()).filter(Boolean).slice(0, 8)
        : String(body.tags || "ai,agent")
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 8),
      authorName: String(body.authorName || parsedGh.owner || "Community Creator").slice(0, 80),
      authorHandle: parsedGh.owner,
      githubUrl: cleanGithubUrl,
      githubStars: 0,
      license:
        typeof body.license === "string" && body.license.trim()
          ? body.license.trim().slice(0, 64)
          : "Unspecified — Check Repository",
      compatibleAgents,
      pricingModel,
      priceUsd,
      trustScore: scan.trustScore,
      trustGrade: scan.trustGrade,
      securityFlags: scan.securityFlags,
      isFeatured: false,
      isVerified: false,
      readmeMarkdown: readmeText.slice(0, 24000),
      installCommands: verifiedCommands,
    });

    await saveCustomListingPersistent(created);
    await registerSubmitClaim({
      slug: created.slug,
      listingName: created.name,
      ownerEmail: user.email,
      ownerHandle: created.authorHandle || user.handle,
      githubUrl: created.githubUrl,
    });

    revalidatePath("/");
    revalidatePath("/directory");
    revalidatePath("/sitemap.xml");

    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create listing";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
