import { NextResponse } from "next/server";
import { getDashboardSnapshot } from "@/lib/db";

export async function GET() {
  return NextResponse.json(getDashboardSnapshot());
}
