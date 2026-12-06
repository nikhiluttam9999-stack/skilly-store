import type { Metadata } from "next";
import { TeamsStudioClient } from "@/components/TeamsStudioClient";
import { SITE_URL } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Skilly Teams — Enterprise AI Skill Allowlists & Security Policies",
  description:
    "Enforce Trust Grade floors, commit-SHA pinning, and approved AI skill/MCP allowlists across Antigravity, Claude Code, Cursor, Gemini CLI, Codex, and Windsurf.",
  alternates: { canonical: `${SITE_URL}/teams` },
};

export default function TeamsPage() {
  return <TeamsStudioClient />;
}
