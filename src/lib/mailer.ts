import nodemailer from "nodemailer";

export interface EmailSendResult {
  delivered: boolean;
  provider: "resend" | "smtp" | "preview";
}

export function isEmailProviderConfigured(): boolean {
  return Boolean(
    process.env.RESEND_API_KEY ||
      (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) ||
      (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD)
  );
}

export async function sendVerificationCodeEmail(
  toEmail: string,
  code: string,
  purpose: "signup" | "login" | "reset"
): Promise<EmailSendResult> {
  const subject =
    purpose === "signup"
      ? `${code} is your Skilly Store verification code`
      : purpose === "reset"
        ? `${code} is your Skilly Store password reset code`
        : `${code} is your Skilly Store sign-in code`;

  const actionPhrase =
    purpose === "signup"
      ? "verify your email and finish creating your account"
      : purpose === "reset"
        ? "verify your email and set a new password"
        : "sign in to your account";

  const text = `Your Skilly Store 6-digit verification code is: ${code}\n\nThis code expires in 10 minutes. If you didn't request this, you can safely ignore this email.`;
  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;background:#0b0f18;color:#f3f4f6;border-radius:16px;border:1px solid #1e293b;">
      <h2 style="margin:0 0 8px;font-size:20px;color:#ffffff;">Skilly Store</h2>
      <p style="margin:0 0 20px;font-size:14px;color:#94a3b8;">
        Use this 6-digit verification code to ${actionPhrase}:
      </p>
      <div style="background:#111827;border:1px solid #10b981;border-radius:12px;padding:16px;text-align:center;font-size:32px;font-weight:700;letter-spacing:8px;color:#34d399;">
        ${code}
      </div>
      <p style="margin:20px 0 0;font-size:12px;color:#64748b;">
        Expires in 10 minutes. If you did not request this code, please ignore this email.
      </p>
    </div>
  `;

  // 1. Resend HTTP API (recommended on Vercel)
  if (process.env.RESEND_API_KEY) {
    const from = process.env.EMAIL_FROM || "Skilly Store <onboarding@resend.dev>";
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [toEmail],
        subject,
        html,
        text,
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`Resend delivery failed (${res.status}): ${errText}`);
    }
    return { delivered: true, provider: "resend" };
  }

  // 2. SMTP or Gmail App Password via Nodemailer
  const smtpUser = process.env.SMTP_USER || process.env.GMAIL_USER;
  const smtpPass = process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD;
  if (smtpUser && smtpPass) {
    const transporter = process.env.SMTP_HOST
      ? nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: Number(process.env.SMTP_PORT || 587),
          secure: Number(process.env.SMTP_PORT) === 465,
          auth: { user: smtpUser, pass: smtpPass },
        })
      : nodemailer.createTransport({
          service: "gmail",
          auth: { user: smtpUser, pass: smtpPass },
        });

    await transporter.sendMail({
      from: process.env.EMAIL_FROM || `Skilly Store <${smtpUser}>`,
      to: toEmail,
      subject,
      text,
      html,
    });
    return { delivered: true, provider: "smtp" };
  }

  // 3. No email provider configured yet -> explicit preview mode
  return { delivered: false, provider: "preview" };
}
