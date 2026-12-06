import { ImageResponse } from "next/og";
import { getCatalogStats } from "@/lib/db";

export const alt = "Skilly Store — Verified AI Skills, MCP Servers, Plugins & CLI";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  const stats = getCatalogStats();
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px",
          background: "linear-gradient(140deg, #090b10 0%, #101726 55%, #0c1f1a 100%)",
          color: "#f8fafc",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 14,
              background: "linear-gradient(135deg, #10b981 0%, #6366f1 100%)",
              color: "#090b10",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 32,
              fontWeight: 800,
            }}
          >
            S
          </div>
          <span style={{ fontSize: 32, fontWeight: 700, color: "#34d399" }}>
            Skilly Store · skilly-store.vercel.app
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div style={{ display: "flex", fontSize: 56, fontWeight: 800, lineHeight: 1.12 }}>
            Verified AI Agent Skills, MCP Servers &amp; CLI
          </div>
          <div style={{ display: "flex", fontSize: 28, color: "#cbd5e1", lineHeight: 1.35 }}>
            {`${stats.total.toLocaleString()}+ trust-graded extensions for Antigravity, Claude Code, Cursor, Gemini CLI & Codex`}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: 24,
            color: "#94a3b8",
          }}
        >
          <span>npx skilly-store install &lt;slug&gt;</span>
          <span style={{ color: "#34d399" }}>by LUPIX AI · Free Open Directory</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
