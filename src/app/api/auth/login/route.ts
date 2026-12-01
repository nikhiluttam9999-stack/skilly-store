import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  createSessionToken,
  hashPassword,
  SESSION_COOKIE_NAME,
  verifyOtpChallengeToken,
  verifyPassword,
} from "@/lib/auth";
import { createUser, findUserByEmail, toPublicUser } from "@/lib/db";
import { PublicUser } from "@/lib/types";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const method = body.method === "otp" ? "otp" : "password";

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    let signedInUser: PublicUser | null = null;

    if (method === "otp") {
      const code = String(body.code || "").trim();
      const challengeToken = String(body.challengeToken || "");
      const check = verifyOtpChallengeToken({
        token: challengeToken,
        email,
        purpose: "login",
        code,
      });
      if (!check.ok) {
        return NextResponse.json(
          { error: check.error || "Invalid 6-digit code." },
          { status: 401 }
        );
      }

      if (
        process.env.ADMIN_EMAIL &&
        email === process.env.ADMIN_EMAIL.toLowerCase()
      ) {
        signedInUser = {
          id: "env-admin",
          name: "Store Admin",
          handle: "admin",
          email,
          role: "admin",
          emailVerified: true,
          createdAt: new Date().toISOString(),
        };
      } else {
        const existing = findUserByEmail(email);
        if (existing) {
          signedInUser = toPublicUser(existing);
        } else {
          // Passwordless sign-in auto-creates a verified Member account
          const handle = email.split("@")[0].replace(/[^a-z0-9_-]/g, "") || "member";
          signedInUser = createUser({
            name: handle,
            handle,
            email,
            passwordHash: hashPassword(crypto.randomUUID()),
            role: "user",
            emailVerified: true,
          });
        }
      }
    } else {
      const password = String(body.password || "");
      if (!password) {
        return NextResponse.json(
          { error: "Email and password are required." },
          { status: 400 }
        );
      }

      if (
        process.env.ADMIN_EMAIL &&
        process.env.ADMIN_PASSWORD &&
        email === process.env.ADMIN_EMAIL.toLowerCase() &&
        password === process.env.ADMIN_PASSWORD
      ) {
        signedInUser = {
          id: "env-admin",
          name: "Store Admin",
          handle: "admin",
          email,
          role: "admin",
          emailVerified: true,
          createdAt: new Date().toISOString(),
        };
      } else {
        const record = findUserByEmail(email);
        if (!record || !verifyPassword(password, record.passwordHash)) {
          return NextResponse.json(
            { error: "Invalid email or password." },
            { status: 401 }
          );
        }
        signedInUser = toPublicUser(record);
        if (
          process.env.ADMIN_EMAIL &&
          email === process.env.ADMIN_EMAIL.toLowerCase()
        ) {
          signedInUser.role = "admin";
        }
      }
    }

    const token = createSessionToken(signedInUser);
    const res = NextResponse.json({ user: signedInUser });
    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Login failed." }, { status: 500 });
  }
}
