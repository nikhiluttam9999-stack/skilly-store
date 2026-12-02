import { NextRequest, NextResponse } from "next/server";
import {
  attachAuthCookies,
  CRED_VAULT_COOKIE_NAME,
  hashPassword,
  verifyOtpChallengeToken,
} from "@/lib/auth";
import { toPublicUser } from "@/lib/db";
import { UserRecord } from "@/lib/types";
import { resolveUserRecord, saveStoredUser } from "@/lib/user-store";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const newPassword = String(body.newPassword || "");
    const code = String(body.code || "").trim();
    const challengeToken = String(body.challengeToken || "");
    const vaultToken = req.cookies.get(CRED_VAULT_COOKIE_NAME)?.value;

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }
    if (newPassword.length < 6) {
      return NextResponse.json(
        { error: "New password must be at least 6 characters." },
        { status: 400 }
      );
    }

    const check = verifyOtpChallengeToken({
      token: challengeToken,
      email,
      purpose: "reset",
      code,
    });
    if (!check.ok) {
      return NextResponse.json(
        { error: check.error || "Invalid verification code." },
        { status: 400 }
      );
    }

    const existing = await resolveUserRecord(email, vaultToken);
    const now = new Date().toISOString();
    const handle =
      existing?.handle ||
      email.split("@")[0].replace(/[^a-z0-9_-]/g, "") ||
      "member";

    const updatedRecord: UserRecord = {
      id: existing?.id || `usr-${Date.now()}`,
      name: existing?.name || handle,
      handle,
      email,
      passwordHash: hashPassword(newPassword),
      hasPassword: true,
      role: existing?.role || "user",
      emailVerified: true,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    const saved = await saveStoredUser(updatedRecord);
    const signedInUser = toPublicUser(saved);
    if (
      process.env.ADMIN_EMAIL &&
      email === process.env.ADMIN_EMAIL.toLowerCase()
    ) {
      signedInUser.role = "admin";
    }

    const res = NextResponse.json({ user: signedInUser });
    attachAuthCookies(res, signedInUser, saved, vaultToken);
    return res;
  } catch {
    return NextResponse.json(
      { error: "Failed to reset password." },
      { status: 500 }
    );
  }
}
