import { NextRequest, NextResponse } from "next/server";
import { importFromGitHubUrl } from "@/lib/github";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    if (!body.url) {
      return NextResponse.json({ error: "GitHub URL is required" }, { status: 400 });
    }
    const preview = await importFromGitHubUrl(String(body.url));
    return NextResponse.json({ preview });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to inspect GitHub repo";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
