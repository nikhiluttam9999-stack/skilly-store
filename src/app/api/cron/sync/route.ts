import { NextRequest, NextResponse } from "next/server";
import { runCatalogAutoSync } from "@/lib/sync";

export async function GET(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const isProd = process.env.NODE_ENV === "production" || process.env.VERCEL === "1";

  if (isProd && !cronSecret) {
    return NextResponse.json(
      { error: "CRON_SECRET is not configured in production." },
      { status: 503 }
    );
  }

  if (cronSecret) {
    const auth = req.headers.get("authorization");
    if (auth !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  try {
    const result = await runCatalogAutoSync("vercel-cron");
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Cron sync failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
