import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { createListing, getAllListings } from "@/lib/db";
import { scanSecurityContent } from "@/lib/github";
import { AgentTarget, ItemType, PricingModel } from "@/lib/types";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") || "").trim().toLowerCase();
  const type = searchParams.get("type") || "all";
  const agent = searchParams.get("agent") || "all";
  const pricing = searchParams.get("pricing") || "all";
  const sort = searchParams.get("sort") || "popular";

  let items = getAllListings();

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

  return NextResponse.json({ items, total: items.length });
}

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json(
        { error: "Please sign in to publish an extension." },
        { status: 401 }
      );
    }
    const body = await req.json();
    if (!body.name || !body.githubUrl) {
      return NextResponse.json(
        { error: "Name and GitHub URL are required." },
        { status: 400 }
      );
    }

    const scan = scanSecurityContent(
      `${body.readmeMarkdown || ""}\n${body.description || ""}`
    );

    const pricingModel: PricingModel = body.pricingModel || "free";
    const priceUsd =
      pricingModel === "free" ? 0 : Math.max(1, Number(body.priceUsd || 9));

    const slug =
      body.slug ||
      String(body.name)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");

    const created = createListing({
      slug,
      name: String(body.name).trim(),
      tagline: String(body.tagline || body.description || "").slice(0, 120),
      description: String(body.description || body.tagline || ""),
      itemType: (body.itemType as ItemType) || "skill",
      category: String(body.category || "Workflows & Productivity"),
      tags: Array.isArray(body.tags)
        ? body.tags
        : String(body.tags || "ai,agent")
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
      authorName: String(body.authorName || body.authorHandle || "Community Creator"),
      authorHandle: String(body.authorHandle || "creator"),
      githubUrl: String(body.githubUrl).trim(),
      githubStars: Number(body.githubStars || 0),
      license: String(body.license || "MIT"),
      compatibleAgents:
        Array.isArray(body.compatibleAgents) && body.compatibleAgents.length > 0
          ? body.compatibleAgents
          : ["Antigravity", "Claude Code", "Cursor"],
      pricingModel,
      priceUsd,
      trustScore: body.trustScore ?? scan.trustScore,
      trustGrade: body.trustGrade ?? scan.trustGrade,
      securityFlags: body.securityFlags ?? scan.securityFlags,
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

    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create listing";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
