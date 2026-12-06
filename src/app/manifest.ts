import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Skilly Store — Verified AI Skills, MCP Servers & Plugins",
    short_name: "Skilly Store",
    description:
      "Browse and install security-checked AI coding agent skills, MCP servers, plugins, and coding artifacts for Antigravity, Claude Code, Cursor, Gemini CLI, and Codex.",
    start_url: "/",
    display: "standalone",
    background_color: "#090b10",
    theme_color: "#10b981",
    icons: [
      {
        src: "/icon",
        sizes: "32x32",
        type: "image/png",
      },
    ],
  };
}
