import { NextRequest, NextResponse } from "next/server";
import {
  CRED_VAULT_COOKIE_NAME,
  createOtpChallengeToken,
  generateOtpCode,
  OtpPurpose,
} from "@/lib/auth";
import { sendVerificationCodeEmail } from "@/lib/mailer";
import { resolveUserRecord } from "@/lib/user-store";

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

    if (purpose === "signup") {
      const vaultToken = req.cookies.get(CRED_VAULT_COOKIE_NAME)?.value;
      const existing = await resolveUserRecord(email, vaultToken);
      if (existing) {
        return NextResponse.json(
          {
            error:
              existing.hasPassword === false
                ? "An account with this email already exists via Email Code. Sign in and use 'Forgot or set password?' to add a password."
                : "An account with this email already exists. Please sign in instead.",
          },
          { status: 409 }
        );
      }
    }

    const code = generateOtpCode();
    const challengeToken = createOtpChallengeToken(email, purpose, code);
    const delivery = await sendVerificationCodeEmail(email, code, purpose);

    return NextResponse.json({
      sent: true,
      provider: delivery.provider,
      delivered: delivery.delivered,
      challengeToken,
      ...(delivery.delivered ? {} : { previewCode: code }),
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to send verification code.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
