import { NextRequest, NextResponse } from "next/server";
import { createOtpChallengeToken, generateOtpCode, OtpPurpose } from "@/lib/auth";
import { findUserByEmail } from "@/lib/db";
import { sendVerificationCodeEmail } from "@/lib/mailer";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const purpose: OtpPurpose = body.purpose === "login" ? "login" : "signup";

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (purpose === "signup" && findUserByEmail(email)) {
      return NextResponse.json(
        { error: "An account with this email already exists. Please sign in instead." },
        { status: 409 }
      );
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
