import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { getClientIp, getSessionUser } from "@/lib/auth";
import { parseGitHubSlug } from "@/lib/github";
import {
  addBlocklistEntry,
  saveTakedownTicket,
  setAdminOverridePersistent,
} from "@/lib/store-redis-ext";
import { checkAuthRateLimit } from "@/lib/user-store";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const limit = await checkAuthRateLimit(`takedown:${ip}`, 5, 3600);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Too many requests. Wait ${limit.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }

  const slug = typeof body.slug === "string" ? body.slug.trim().toLowerCase() : "";
  const githubUrl = typeof body.githubUrl === "string" ? body.githubUrl.trim() : "";
  const reason = String(body.reason || "").trim().slice(0, 500);
  const contactEmail = String(body.email || "").trim().toLowerCase();

  if ((!slug && !githubUrl) || !reason || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
    return NextResponse.json(
      { error: "Provide slug or GitHub URL, reason, and a valid contact email." },
      { status: 400 }
    );
  }

  const user = await getSessionUser();
  const isAdmin = user?.role === "admin";
  const parsed = githubUrl ? parseGitHubSlug(githubUrl) : null;
  if (githubUrl && !parsed) {
    return NextResponse.json({ error: "Invalid GitHub URL." }, { status: 400 });
  }

  const cleanRepoUrl = parsed
    ? `https://github.com/${parsed.owner.toLowerCase()}/${parsed.repo.toLowerCase()}`
    : undefined;

  // Immediate auto-block is restricted to authenticated admins to prevent anonymous unlisting abuse.
  if (isAdmin) {
    if (slug) {
      await addBlocklistEntry({
        key: `slug:${slug}`,
        slug,
        reason,
        requestedBy: contactEmail,
      });
      await setAdminOverridePersistent(slug, { deleted: true });
      revalidatePath(`/items/${encodeURIComponent(slug)}`);
    }
    if (cleanRepoUrl) {
      await addBlocklistEntry({
        key: `repo:${cleanRepoUrl}`,
        slug: slug || undefined,
        githubUrl: cleanRepoUrl,
        reason,
        requestedBy: contactEmail,
      });
    }
    await saveTakedownTicket({
      slug: slug || undefined,
      githubUrl: cleanRepoUrl,
      reason,
      requestedBy: contactEmail,
      status: "approved",
    });
    revalidatePath("/");
    revalidatePath("/directory");
    revalidatePath("/sitemap.xml");
    return NextResponse.json(
      {
        received: true,
        status: "approved",
        message: "Listing blocked immediately and excluded from catalog discovery.",
      },
      { status: 201 }
    );
  }

  const ticket = await saveTakedownTicket({
    slug: slug || undefined,
    githubUrl: cleanRepoUrl,
    reason,
    requestedBy: contactEmail,
    status: "pending",
  });

  return NextResponse.json(
    {
      received: true,
      ticketId: ticket.id,
      status: "pending",
      message:
        "Takedown / opt-out request logged for ownership verification. Verified requests are removed cleanly within 24 hours.",
    },
    { status: 202 }
  );
}
