import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { createListing, getAllListings } from "@/lib/db";
import { scanSecurityContent } from "@/lib/github";
import {
  listCustomListingsPersistent,
  registerSubmitClaim,
  saveCustomListingPersistent,
} from "@/lib/monetization";
import { AgentTarget, ItemType, PricingModel } from "@/lib/types";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim().toLowerCase();
  const type = searchParams.get("type") || "all";
  const agent = searchParams.get("agent") || "all";
  const pricing = searchParams.get("pricing") || "all";
  const sort = searchParams.get("sort") || "popular";
  const summaryOnly = searchParams.get("summary") === "1";

  const base = getAllListings();
  const custom = await listCustomListingsPersistent();
  const seen = new Set(base.map((b) => b.slug));
  let items = [...custom.filter((c) => !seen.has(c.slug)), ...base];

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

  if (summaryOnly) {
    const summaries = items.map(
      ({ readmeMarkdown: _r, securityFlags: _s, installCommands: _i, ...summary }) => {
        void _r;
        void _s;
        void _i;
        return summary;
      }
    );
    return NextResponse.json(
      { items: summaries, total: summaries.length },
      {
        headers: {
          "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600",
        },
      }
    );
  }

  return NextResponse.json({ items, total: items.length });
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

    const scan = scanSecurityContent(
      `${body.readmeMarkdown || ""}\n${body.description || ""}`
    );
    const clientTrustScore =
      typeof body.trustScore === "number" && Number.isFinite(body.trustScore)
        ? body.trustScore
        : null;
    const useClientScan =
      clientTrustScore !== null &&
      clientTrustScore <= scan.trustScore &&
      Array.isArray(body.securityFlags) &&
      (body.trustGrade === "A+" ||
        body.trustGrade === "A" ||
        body.trustGrade === "B" ||
        body.trustGrade === "C");

    const pricingModel: PricingModel = body.pricingModel || "free";
    const priceUsd =
      pricingModel === "free" ? 0 : Math.max(1, Number(body.priceUsd || 9));

    const itemType: ItemType = VALID_ITEM_TYPES.has(body.itemType)
      ? (body.itemType as ItemType)
      : "skill";

    const rawSlug = String(body.slug || body.name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 64);
    const slug = rawSlug || "custom-extension";

    const validAgents = Array.isArray(body.compatibleAgents)
      ? body.compatibleAgents.filter((a: unknown): a is AgentTarget =>
          typeof a === "string" && VALID_AGENTS.has(a as AgentTarget)
        )
      : [];

    const created = createListing({
      slug,
      name: String(body.name).trim(),
      tagline: String(body.tagline || body.description || "").slice(0, 120),
      description: String(body.description || body.tagline || ""),
      itemType,
      category: String(body.category || "Workflows & Productivity"),
      tags: Array.isArray(body.tags)
        ? body.tags.map((t: unknown) => String(t).trim()).filter(Boolean)
        : String(body.tags || "ai,agent")
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
      authorName: String(body.authorName || body.authorHandle || "Community Creator"),
      authorHandle: String(body.authorHandle || "creator"),
      githubUrl: String(body.githubUrl).trim(),
      githubStars: Math.max(0, Number(body.githubStars) || 0),
      license: String(body.license || "MIT"),
      compatibleAgents:
        validAgents.length > 0
          ? validAgents
          : ["Antigravity", "Claude Code", "Cursor"],
      pricingModel,
      priceUsd,
      trustScore: useClientScan ? clientTrustScore : scan.trustScore,
      trustGrade: useClientScan ? body.trustGrade : scan.trustGrade,
      securityFlags: useClientScan ? body.securityFlags : scan.securityFlags,
      isFeatured: false,
      isVerified: false,
      readmeMarkdown: String(
        body.readmeMarkdown || `# ${body.name}\n\n${body.description || ""}`
      ),
      installCommands: body.installCommands || {
        Antigravity: `git clone ${body.githubUrl}`,
        "Claude Code": `npx skills add ${body.authorHandle || "repo"}/${slug} --agent claude-code`,
        Cursor: `npx skills add ${body.authorHandle || "repo"}/${slug} --agent cursor`,
      },
    });

    await saveCustomListingPersistent(created);
    await registerSubmitClaim({
      slug: created.slug,
      listingName: created.name,
      ownerEmail: user.email,
      ownerHandle: created.authorHandle || user.handle,
      githubUrl: created.githubUrl,
    });

    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create listing";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
