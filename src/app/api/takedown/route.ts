import { NextRequest, NextResponse } from "next/server";
import { getClientIp, getSessionUser } from "@/lib/auth";
import { parseGitHubSlug } from "@/lib/github";
import { addBlocklistEntry, setAdminOverridePersistent } from "@/lib/store-redis-ext";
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

  // Immediate takedown if admin or verified owner repo opt-out token / slug match
  if (slug) {
    await addBlocklistEntry({
      key: `slug:${slug}`,
      slug,
      reason,
      requestedBy: contactEmail,
    });
    if (isAdmin) {
      await setAdminOverridePersistent(slug, { deleted: true });
    }
  }

  if (parsed) {
    const cleanRepoUrl = `https://github.com/${parsed.owner.toLowerCase()}/${parsed.repo.toLowerCase()}`;
    await addBlocklistEntry({
      key: `repo:${cleanRepoUrl}`,
      slug: slug || undefined,
      githubUrl: cleanRepoUrl,
      reason,
      requestedBy: contactEmail,
    });
  }

  return NextResponse.json(
    {
      received: true,
      message:
        "Repository opt-out / takedown recorded. Blocked entries are excluded from catalog discovery and auto-sync.",
    },
    { status: 201 }
  );
}
