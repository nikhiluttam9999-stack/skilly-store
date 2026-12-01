import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { hasAnyAdmin } from "@/lib/db";
import { isEmailProviderConfigured } from "@/lib/mailer";

export async function GET() {
  const user = await getSessionUser();
  return NextResponse.json({
    user,
    needsAdminSetup: !hasAnyAdmin() && !process.env.ADMIN_EMAIL,
    emailProviderConfigured: isEmailProviderConfigured(),
  });
}
