import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getDashboardSnapshot } from "@/lib/db";

export async function GET() {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json(
      { error: "Admin authentication required." },
      { status: user ? 403 : 401 }
    );
  }
  return NextResponse.json(getDashboardSnapshot());
}
