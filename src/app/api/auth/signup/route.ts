import { NextRequest, NextResponse } from "next/server";
import {
  attachAuthCookies,
  CRED_VAULT_COOKIE_NAME,
  hashPassword,
  verifyOtpChallengeToken,
} from "@/lib/auth";
import { toPublicUser } from "@/lib/db";
import { UserRecord, UserRole } from "@/lib/types";
import { resolveUserRecord, saveStoredUser } from "@/lib/user-store";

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
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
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

    // Public signup is strictly limited to Member or Creator
    const role: UserRole = requestedRole === "creator" ? "creator" : "user";

    const handle =
      String(body.handle || "")
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, "") ||
      email.split("@")[0].replace(/[^a-z0-9_-]/g, "") ||
      "member";

    const now = new Date().toISOString();
    const record: UserRecord = {
      id: `usr-${Date.now()}`,
      name,
      handle,
      email,
      passwordHash: hashPassword(password),
      hasPassword: true,
      role,
      emailVerified: true,
      createdAt: now,
      updatedAt: now,
    };

    const saved = await saveStoredUser(record);
    const user = toPublicUser(saved);

    const res = NextResponse.json({ user }, { status: 201 });
    attachAuthCookies(res, user, saved, vaultToken);
    return res;
  } catch {
    return NextResponse.json(
      { error: "Failed to create account." },
      { status: 500 }
    );
  }
}
