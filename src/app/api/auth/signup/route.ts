import { NextRequest, NextResponse } from "next/server";
import {
  attachAuthCookies,
  CRED_VAULT_COOKIE_NAME,
  getClientIp,
  hashPassword,
  verifyOtpChallengeToken,
} from "@/lib/auth";
import { toPublicUser } from "@/lib/db";
import { UserRecord, UserRole } from "@/lib/types";
import {
  checkAuthRateLimit,
  resolveUserRecord,
  saveStoredUser,
} from "@/lib/user-store";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const requestedRole = String(body.role || "user");
    const code = String(body.code || "").trim();
    const challengeToken = String(body.challengeToken || "");
    const vaultToken = req.cookies.get(CRED_VAULT_COOKIE_NAME)?.value;

    const ip = getClientIp(req);
    const limit = await checkAuthRateLimit(`signup:${ip}`, 10, 600);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Too many signup attempts. Please try again shortly." },
        { status: 429 }
      );
    }

    if (!name || !email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Please enter a valid name and email address." },
        { status: 400 }
      );
    }
    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }

    const existing = await resolveUserRecord(email, vaultToken);
    if (existing && existing.hasPassword !== false) {
      return NextResponse.json(
        { error: "An account with this email already exists. Please sign in instead." },
        { status: 409 }
      );
    }

    const otpCheck = verifyOtpChallengeToken({
      token: challengeToken,
      email,
      purpose: "signup",
      code,
    });
    if (!otpCheck.ok) {
      return NextResponse.json(
        { error: otpCheck.error || "Invalid verification code." },
        { status: 400 }
      );
    }

    // Public signup is limited to Member or Creator (unless verified email matches ADMIN_EMAIL)
    const isAdminEmail =
      Boolean(process.env.ADMIN_EMAIL) &&
      email === process.env.ADMIN_EMAIL!.toLowerCase();
    const role: UserRole =
      isAdminEmail || existing?.role === "admin"
        ? "admin"
        : requestedRole === "creator"
          ? "creator"
          : "user";

    const handle =
      String(body.handle || "")
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, "") ||
      existing?.handle ||
      email.split("@")[0].replace(/[^a-z0-9_-]/g, "") ||
      "member";

    const now = new Date().toISOString();
    const record: UserRecord = {
      id: existing?.id || `usr-${Date.now()}`,
      name,
      handle,
      email,
      passwordHash: hashPassword(password),
      hasPassword: true,
      role,
      emailVerified: true,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    const saved = await saveStoredUser(record);
    const user = toPublicUser(saved);

    const res = NextResponse.json({ user }, { status: 201 });
    attachAuthCookies(res, user, saved, vaultToken);
    return res;
  } catch (err) {
    const message =
      err instanceof Error && err.message.includes("Redis")
        ? "Temporary database error saving your account. Please try again."
        : "Failed to create account.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
