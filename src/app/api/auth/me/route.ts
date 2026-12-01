import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { hasAnyAdmin } from "@/lib/db";

export async function GET() {
  const user = await getSessionUser();
  return NextResponse.json({
    user,
    needsAdminSetup: !hasAnyAdmin() && !process.env.ADMIN_EMAIL,
  });
}
