import { NextRequest, NextResponse } from "next/server";
import {
  createSessionToken,
  hashPassword,
  SESSION_COOKIE_NAME,
  verifyOtpChallengeToken,
} from "@/lib/auth";
import { createUser, findUserByEmail, hasAnyAdmin } from "@/lib/db";
import { UserRole } from "@/lib/types";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const requestedRole = String(body.role || "user");
    const code = String(body.code || "").trim();
    const challengeToken = String(body.challengeToken || "");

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
    if (findUserByEmail(email)) {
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

    const canSetupAdmin = !hasAnyAdmin() && !process.env.ADMIN_EMAIL;
    let role: UserRole = "user";
    if (requestedRole === "creator") role = "creator";
    else if (requestedRole === "admin" && canSetupAdmin) role = "admin";

    const handle =
      String(body.handle || "")
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, "") ||
      email.split("@")[0].replace(/[^a-z0-9_-]/g, "");

    const user = createUser({
      name,
      handle,
      email,
      passwordHash: hashPassword(password),
      role,
      emailVerified: true,
    });

    const token = createSessionToken(user);
    const res = NextResponse.json({ user }, { status: 201 });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Failed to create account." }, { status: 500 });
  }
}
