import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getTrafficEvents } from "@/lib/db";

function csvEscape(value: string | undefined): string {
  const raw = value ?? "";
  // Neutralize spreadsheet formula injection (=, +, -, @, tab, CR)
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r\t]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json(
      { error: "Admin authentication required." },
      { status: user ? 403 : 401 }
    );
  }
  const { searchParams } = new URL(req.url);
  const format = searchParams.get("format") || "csv";
  const events = getTrafficEvents();

  if (format === "json") {
    return new NextResponse(JSON.stringify({ exportedAt: new Date().toISOString(), events }, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": 'attachment; filename="skilly-store-traffic.json"',
      },
    });
  }

  const header = "id,timestamp,eventType,path,slug,query,sessionId,referrer,deviceType,browser";
  const rows = events.map((e) =>
    [
      csvEscape(e.id),
      csvEscape(e.timestamp),
      csvEscape(e.eventType),
      csvEscape(e.path),
      csvEscape(e.slug),
      csvEscape(e.query),
      csvEscape(e.sessionId),
      csvEscape(e.referrer),
      csvEscape(e.deviceType),
      csvEscape(e.browser),
    ].join(",")
  );
  const csv = [header, ...rows].join("\n");

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="skilly-store-traffic.csv"',
    },
  });
}
