import { AgentTarget } from "./types";

export interface StarterPack {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  targetAgent: AgentTarget;
  cliAgentFlag: string;
  slugs: string[];
}

export const PACKS: StarterPack[] = [
  {
    slug: "claude-code-essentials",
    name: "Claude Code Engineering Essentials",
    tagline: "Core A+ audited workflows for planning, building, testing, and MCP authoring.",
    description:
      "A pre-audited A+ starter bundle for Anthropic Claude Code combining test-first engineering skills, web artifact builders, Playwright testing, and MCP server architecture.",
    targetAgent: "Claude Code",
    cliAgentFlag: "claude-code",
    slugs: [
      "superpowers-engineering-skill",
      "affaan-m-ecc",
      "anthropic-skill-creator-skill-1598",
      "anthropic-webapp-testing-skill-1602",
      "anthropic-mcp-builder-skill-1595",
    ],
  },
  {
    slug: "antigravity-agent-stack",
    name: "Antigravity Full-Stack Builder Pack",
    tagline: "High-leverage A+ skills for frontend craft, MCP tools, and multi-agent shipping.",
    description:
      "Audited SKILL.md workflows tailored for Google Antigravity (~/.gemini/config/skills), covering frontend design systems, PDF/docs tooling, and MCP builder guides.",
    targetAgent: "Antigravity",
    cliAgentFlag: "antigravity",
    slugs: [
      "superpowers-engineering-skill",
      "anthropic-frontend-design-skill-1593",
      "anthropic-web-artifacts-builder-skill-1601",
      "anthropic-mcp-builder-skill-1595",
      "reactive-resume-skills",
    ],
  },
  {
    slug: "cursor-security-pack",
    name: "Cursor Safe Engineering & QA Pack",
    tagline: "Zero-high-finding skills & QA automation audited for enterprise repositories.",
    description:
      "Every extension in this bundle holds an A+ security grade with zero destructive filesystem or prompt-injection findings, ready to enforce via Skilly Teams allowlists.",
    targetAgent: "Cursor",
    cliAgentFlag: "cursor",
    slugs: [
      "anthropic-doc-coauthoring-skill-1591",
      "anthropic-webapp-testing-skill-1602",
      "anthropic-frontend-design-skill-1593",
      "dockndevai-mcp-grafana",
    ],
  },
  {
    slug: "document-automation-pack",
    name: "Document & Office Automation Pack",
    tagline: "Generate, parse, and transform PDF, DOCX, PPTX, and XLSX workflows.",
    description:
      "Official Anthropic A+ audited document-processing skills for Antigravity, Claude Code, Cursor, Gemini CLI, and Codex.",
    targetAgent: "Gemini CLI",
    cliAgentFlag: "gemini-cli",
    slugs: [
      "anthropic-pdf-skill-1596",
      "anthropic-docx-skill-1592",
      "anthropic-pptx-skill-1597",
      "anthropic-xlsx-skill-1603",
    ],
  },
];

export function getPackBySlug(slug: string): StarterPack | undefined {
  return PACKS.find((p) => p.slug === slug);
}
