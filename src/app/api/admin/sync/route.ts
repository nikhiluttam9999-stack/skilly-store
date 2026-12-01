import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { runCatalogAutoSync } from "@/lib/sync";

export async function POST() {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json(
      { error: "Admin authentication required." },
      { status: user ? 403 : 401 }
    );
  }

  try {
    const result = await runCatalogAutoSync("manual-admin");
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Auto-sync failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
