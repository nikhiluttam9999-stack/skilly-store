import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  attachAuthCookies,
  burnDummyPasswordCheck,
  CRED_VAULT_COOKIE_NAME,
  getClientIp,
  hashPassword,
  verifyOtpChallengeToken,
  verifyPassword,
} from "@/lib/auth";
import { toPublicUser } from "@/lib/db";
import { PublicUser, UserRecord } from "@/lib/types";
import {
  checkAuthRateLimit,
  clearAuthRateLimit,
  resolveUserRecord,
  saveStoredUser,
} from "@/lib/user-store";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const method = body.method === "otp" ? "otp" : "password";
    const vaultToken = req.cookies.get(CRED_VAULT_COOKIE_NAME)?.value;
    const ip = getClientIp(req);

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const isAdminEmail =
      Boolean(process.env.ADMIN_EMAIL) &&
      email === process.env.ADMIN_EMAIL!.toLowerCase();

    let signedInUser: PublicUser | null = null;
    let vaultRecord: UserRecord | null = null;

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

      const existing = await resolveUserRecord(email, vaultToken);
      if (existing) {
        signedInUser = toPublicUser(existing);
        if (isAdminEmail) signedInUser.role = "admin";
        if (existing.hasPassword !== false) {
          vaultRecord = existing;
        }
      } else {
        // Passwordless sign-in auto-creates a verified account marked without a user password
        const handle =
          isAdminEmail
            ? "admin"
            : email.split("@")[0].replace(/[^a-z0-9_-]/g, "") || "member";
        const now = new Date().toISOString();
        const created = await saveStoredUser({
          id: isAdminEmail ? "env-admin" : `usr-${Date.now()}`,
          name: isAdminEmail ? "Store Admin" : handle,
          handle,
          email,
          passwordHash: hashPassword(crypto.randomUUID()),
          hasPassword: false,
          role: isAdminEmail ? "admin" : "user",
          emailVerified: true,
          createdAt: now,
          updatedAt: now,
        });
        signedInUser = toPublicUser(created);
      }
    } else {
      const password = String(body.password || "");
      if (!password) {
        return NextResponse.json(
          { error: "Email and password are required." },
          { status: 400 }
        );
      }

      const pwdBucket = `pwd:${ip}:${email}`;
      const limit = await checkAuthRateLimit(pwdBucket, 10, 900);
      if (!limit.allowed) {
        return NextResponse.json(
          {
            error: `Too many sign-in attempts. Please wait ${limit.retryAfterSec} seconds or use Email Code / Reset Password.`,
          },
          { status: 429 }
        );
      }

      if (
        isAdminEmail &&
        process.env.ADMIN_PASSWORD &&
        password === process.env.ADMIN_PASSWORD
      ) {
        await clearAuthRateLimit(pwdBucket);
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
        const record = await resolveUserRecord(email, vaultToken);
        if (!record) {
          burnDummyPasswordCheck(password);
          return NextResponse.json(
            { error: "Invalid email or password." },
            { status: 401 }
          );
        }
        if (record.hasPassword === false) {
          return NextResponse.json(
            {
              error:
                "This account was created with Email Code and has no password set yet. Sign in with Email Code or click 'Forgot or set password?' below.",
            },
            { status: 401 }
          );
        }
        if (!verifyPassword(password, record.passwordHash)) {
          return NextResponse.json(
            { error: "Invalid email or password." },
            { status: 401 }
          );
        }

        await clearAuthRateLimit(pwdBucket);
        vaultRecord = record;
        signedInUser = toPublicUser(record);
        if (isAdminEmail) {
          signedInUser.role = "admin";
        }
      }
    }

    const res = NextResponse.json({ user: signedInUser });
    attachAuthCookies(res, signedInUser, vaultRecord, vaultToken);
    return res;
  } catch {
    return NextResponse.json({ error: "Login failed." }, { status: 500 });
  }
}
