import { NextRequest, NextResponse } from "next/server";
import {
  CRED_VAULT_COOKIE_NAME,
  createOtpChallengeToken,
  generateOtpCode,
  getClientIp,
  OtpPurpose,
} from "@/lib/auth";
import { sendVerificationCodeEmail } from "@/lib/mailer";
import { checkAuthRateLimit, resolveUserRecord } from "@/lib/user-store";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const purpose: OtpPurpose =
      body.purpose === "login"
        ? "login"
        : body.purpose === "reset"
          ? "reset"
          : "signup";

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const ip = getClientIp(req);
    const limit = await checkAuthRateLimit(`otp:${ip}:${email}`, 6, 600);
    if (!limit.allowed) {
      return NextResponse.json(
        {
          error: `Too many code requests. Please wait ${limit.retryAfterSec} seconds before requesting another code.`,
        },
        { status: 429 }
      );
    }

    if (purpose === "signup") {
      const vaultToken = req.cookies.get(CRED_VAULT_COOKIE_NAME)?.value;
      const existing = await resolveUserRecord(email, vaultToken);
      if (existing && existing.hasPassword !== false) {
        return NextResponse.json(
          {
            error:
              "An account with this email already exists. Please sign in with your password or click 'Forgot or set password?'.",
          },
          { status: 409 }
        );
      }
    }

    const code = generateOtpCode();
    const challengeToken = createOtpChallengeToken(email, purpose, code);
    const delivery = await sendVerificationCodeEmail(email, code, purpose);

    const allowPreview = !delivery.delivered && process.env.VERCEL !== "1";

    return NextResponse.json({
      sent: true,
      provider: delivery.provider,
      delivered: delivery.delivered,
      challengeToken,
      ...(allowPreview ? { previewCode: code } : {}),
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to send verification code.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
