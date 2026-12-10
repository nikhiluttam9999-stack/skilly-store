import { StoreDatabase } from "./types";

export const SEED_DATABASE: StoreDatabase = {
  listings: [
    {
      id: "lst-superpowers",
      slug: "superpowers-engineering-skill",
      name: "Superpowers Engineering Skill",
      tagline: "Disciplined TDD, architecture planning, and code-review workflow for coding agents.",
      description:
        "Enforces a structured engineering loop—design spec, test-first implementation, verification, and clean diffs—so AI coding assistants stop rushing into broken edits.",
      itemType: "skill",
      category: "Engineering & DevOps",
      tags: ["tdd", "workflow", "code-review", "planning"],
      authorName: "Jesse Vincent",
      authorHandle: "obra",
      githubUrl: "https://github.com/obra/superpowers",
      githubStars: 14800,
      license: "MIT",
      compatibleAgents: ["Antigravity", "Claude Code", "Cursor", "Codex"],
      pricingModel: "free",
      priceUsd: 0,
      trustScore: 98,
      trustGrade: "A+",
      securityFlags: [
        {
          severity: "info",
          rule: "Declarative SKILL.md Only",
          detail: "No obfuscated binaries or remote curl-pipe-shell installers detected.",
        },
      ],
      installCount: 42310,
      ratingAvg: 4.9,
      ratingCount: 128,
      isFeatured: true,
      isVerified: true,
      readmeMarkdown: `# Superpowers Engineering Skill

A composable \`SKILL.md\` workflow library that turns any coding agent into a methodical senior engineer.

## What's Included
- **Brainstorming & Spec Check**: Clarifies edge cases before writing files.
- **Test-Driven Loop**: Writes failing tests first, then implements minimal code to pass.
- **Subagent Review Gate**: Verifies diffs against requirements before marking tasks complete.

## Folder Structure
\`\`\`
.claude/skills/superpowers/
├── SKILL.md
└── references/
    ├── testing-checklist.md
    └── review-rubric.md
\`\`\``,
      installCommands: {
        Antigravity: "git clone https://github.com/obra/superpowers ~/.gemini/config/skills/superpowers",
        "Claude Code": "npx skills add obra/superpowers --agent claude-code",
        Cursor: "npx skills add obra/superpowers --agent cursor",
        "Gemini CLI": "npx skills add obra/superpowers --agent gemini-cli",
      },
      createdAt: "2026-10-12T09:00:00Z",
      updatedAt: "2026-11-28T14:20:00Z",
    },
    {
      id: "lst-github-mcp",
      slug: "github-pr-reviewer-mcp",
      name: "GitHub & PR Reviewer MCP",
      tagline: "Connects agents directly to pull requests, diff threads, CI logs, and issue triage.",
      description:
        "Production-ready Model Context Protocol server exposing scoped tools to inspect PR diffs, comment on lines, read GitHub Actions failures, and manage release tags.",
      itemType: "mcp",
      category: "Engineering & DevOps",
      tags: ["mcp", "github", "pull-requests", "ci-cd"],
      authorName: "GitHub Official MCP",
      authorHandle: "github",
      githubUrl: "https://github.com/github/github-mcp-server",
      githubStars: 38400,
      license: "MIT",
      compatibleAgents: ["Antigravity", "Claude Code", "Cursor", "Windsurf", "Gemini CLI"],
      pricingModel: "free",
      priceUsd: 0,
      trustScore: 96,
      trustGrade: "A+",
      securityFlags: [
        {
          severity: "info",
          rule: "Official Remote & Container MCP",
          detail: "Maintained at github/github-mcp-server using scoped Bearer PATs; replaces deprecated @modelcontextprotocol/server-github.",
        },
      ],
      installCount: 68920,
      ratingAvg: 4.8,
      ratingCount: 215,
      isFeatured: true,
      isVerified: true,
      readmeMarkdown: `# GitHub & PR Reviewer MCP (Official GitHub MCP Server)

Give your AI agent structured, maintained access to GitHub repositories, pull requests, issues, and CI workflow logs via GitHub's official MCP server (\`github/github-mcp-server\`), replacing the deprecated \`@modelcontextprotocol/server-github\` npm package.

## Prerequisites
- Create a scoped GitHub Personal Access Token (\`repo\`, \`read:org\` minimal scopes) at \`https://github.com/settings/personal-access-tokens/new\`.
- Run CLI commands in your **local terminal** (not inside \`claude.ai\` web chat).

## Remote MCP Endpoint (Claude Code v2.1.1+ & Claude Web Connectors)
- **URL:** \`https://api.githubcopilot.com/mcp\`

## Exposed MCP Tools
- \`get_pull_request_diff\`: Fetch clean unified diffs per file.
- \`list_workflow_runs\`: Inspect failed CI jobs and logs.
- \`create_review_comment\`: Post line-anchored feedback.

## Configuration (\`mcp.json\`)
\`\`\`json
{
  "mcpServers": {
    "github": {
      "type": "http",
      "url": "https://api.githubcopilot.com/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_GITHUB_PAT"
      }
    }
  }
}
\`\`\``,
      installCommands: {
        Antigravity: 'npx -y mcp-remote https://api.githubcopilot.com/mcp --header "Authorization: Bearer YOUR_GITHUB_PAT"',
        "Claude Code": 'claude mcp add-json github \'{"type":"http","url":"https://api.githubcopilot.com/mcp","headers":{"Authorization":"Bearer YOUR_GITHUB_PAT"}}\'',
        Cursor: 'npx -y mcp-remote https://api.githubcopilot.com/mcp --header "Authorization: Bearer YOUR_GITHUB_PAT"',
        Windsurf: 'npx -y mcp-remote https://api.githubcopilot.com/mcp --header "Authorization: Bearer YOUR_GITHUB_PAT"',
        "Gemini CLI": 'gemini mcp add --transport http github https://api.githubcopilot.com/mcp -H "Authorization: Bearer YOUR_GITHUB_PAT"',
      },
      createdAt: "2026-09-20T12:00:00Z",
      updatedAt: "2026-11-25T10:15:00Z",
    },
    {
      id: "lst-remotion-pro",
      slug: "cinematic-video-remotion-pack",
      name: "Cinematic Video & Remotion Pro Pack",
      tagline: "Full plugin bundle for programmatic 60fps launch videos, captions, and TTS sync.",
      description:
        "Combines Remotion React compositions, beat-synced caption generators, camera glide presets, and automated ffmpeg render pipelines into a single portable agent plugin.",
      itemType: "plugin",
      category: "Video & 3D Creative",
      tags: ["remotion", "video", "captions", "plugin-pack"],
      authorName: "Studio Forge",
      authorHandle: "studioforge",
      githubUrl: "https://github.com/remotion-dev/skills",
      githubStars: 3120,
      license: "Commercial + MIT Core",
      compatibleAgents: ["Antigravity", "Claude Code", "Cursor"],
      pricingModel: "free",
      priceUsd: 0,
      trustScore: 95,
      trustGrade: "A+",
      securityFlags: [
        {
          severity: "warn",
          rule: "Local CLI Execution (ffmpeg)",
          detail: "Runs local ffmpeg and Chromium headless render commands during video export.",
        },
      ],
      installCount: 4890,
      ratingAvg: 4.9,
      ratingCount: 64,
      isFeatured: true,
      isVerified: true,
      readmeMarkdown: `# Cinematic Video & Remotion Pro Pack

Turn product changelogs, scripts, or markdown docs into narrated 60fps MP4 launch films.

## What's Inside the Pro Bundle
- \`plugin.json\` manifest with 6 modular skills
- Word-level animated caption templates
- 14 camera motion & parallax presets
- Memory-safe parallel render script for Windows & macOS`,
      installCommands: {
        Antigravity: "git clone --depth 1 https://github.com/remotion-dev/skills.git ~/.gemini/config/skills/remotion-skills",
        "Claude Code": "npx skills add remotion-dev/skills --agent claude-code",
        Cursor: "npx skills add remotion-dev/skills --agent cursor",
      },
      createdAt: "2026-11-01T11:30:00Z",
      updatedAt: "2026-11-29T09:00:00Z",
    },
    {
      id: "lst-threejs-scene",
      slug: "threejs-procedural-3d-studio",
      name: "Three.js Procedural 3D Studio",
      tagline: "Build interactive 3D WebGL worlds and exploded product teardowns from pure code.",
      description:
        "Teaches agents physically based sky/sun lighting, procedural lathe/extrude geometry, instancing, and 60fps quality tiers without requiring external .glb asset files.",
      itemType: "skill",
      category: "Video & 3D Creative",
      tags: ["threejs", "webgl", "3d", "procedural"],
      authorName: "Open3D Collective",
      authorHandle: "open3d",
      githubUrl: "https://github.com/mrdoob/three.js",
      githubStars: 103500,
      license: "MIT",
      compatibleAgents: ["Antigravity", "Claude Code", "Cursor", "Windsurf"],
      pricingModel: "free",
      priceUsd: 0,
      trustScore: 99,
      trustGrade: "A+",
      securityFlags: [
        {
          severity: "info",
          rule: "Pure Instruction Skill",
          detail: "Contains reference patterns and shaders only; zero shell hooks.",
        },
      ],
      installCount: 15420,
      ratingAvg: 4.8,
      ratingCount: 52,
      isFeatured: false,
      isVerified: true,
      readmeMarkdown: `# Three.js Procedural 3D Studio

Generate architectural scenes, interactive product teardowns, and WebGL heroes from code alone.

## Capabilities
- Procedural geometry builders (sweeps, lathes, instanced foliage)
- Physically-based atmosphere, soft shadows, and bloom post-processing
- Responsive mobile quality-tier fallback`,
      installCommands: {
        Antigravity: "git clone --depth 1 https://github.com/mrdoob/three.js.git ~/.gemini/config/skills/threejs-studio",
        "Claude Code": "npx skills add open3d/threejs-studio --agent claude-code",
        Cursor: "npx skills add open3d/threejs-studio --agent cursor",
      },
      createdAt: "2026-11-05T16:00:00Z",
      updatedAt: "2026-11-26T18:10:00Z",
    },
    {
      id: "lst-postgres-mcp",
      slug: "postgres-safe-analyst-mcp",
      name: "Postgres Read-Only Analyst MCP",
      tagline: "Inspect schemas, explain slow queries, and chart BI metrics safely without write risk.",
      description:
        "Enforces read-only transaction wrappers, row-limit caps, and PII column masking so AI assistants can analyze production replicas safely.",
      itemType: "mcp",
      category: "Data & Analytics",
      tags: ["postgres", "sql", "analytics", "security"],
      authorName: "DataGuard Labs",
      authorHandle: "dataguard",
      githubUrl: "https://github.com/crystaldba/postgres-mcp",
      githubStars: 5400,
      license: "Apache-2.0",
      compatibleAgents: ["Antigravity", "Claude Code", "Cursor", "Gemini CLI"],
      pricingModel: "free",
      priceUsd: 0,
      trustScore: 92,
      trustGrade: "A",
      securityFlags: [
        {
          severity: "info",
          rule: "Read-Only SQL Guard",
          detail: "Blocks INSERT/UPDATE/DELETE/DROP statements at the proxy layer.",
        },
        {
          severity: "warn",
          rule: "Database Connection String",
          detail: "Requires DATABASE_URL environment variable for target DB access.",
        },
      ],
      installCount: 19340,
      ratingAvg: 4.7,
      ratingCount: 89,
      isFeatured: false,
      isVerified: true,
      readmeMarkdown: `# Postgres Read-Only Analyst MCP

Let your agent inspect indexes, run \`EXPLAIN ANALYZE\`, and answer business analytics questions without risking mutations.

## Included Features (Free)
- **Core:** Read-only queries, schema graph, \`EXPLAIN\` advisor.
- **Safety:** Multi-DB connection switcher + automatic PII redaction rules.`,
      installCommands: {
        Antigravity: "npx -y @dataguard/postgres-mcp --readonly",
        "Claude Code": "claude mcp add pg-analyst -- npx -y @dataguard/postgres-mcp --readonly",
        Cursor: "npx -y @dataguard/postgres-mcp --readonly",
      },
      createdAt: "2026-10-28T08:40:00Z",
      updatedAt: "2026-11-27T11:05:00Z",
    },
    {
      id: "lst-youtube-seo",
      slug: "youtube-seo-growth-auditor",
      name: "YouTube SEO & Growth Auditor",
      tagline: "Optimize titles, retention hooks, thumbnails, and topic clusters for recommender reach.",
      description:
        "Models session watch-time and viewer persona matching rather than outdated keyword stuffing. Includes channel audit rubrics and competitor gap templates.",
      itemType: "skill",
      category: "Marketing & Growth",
      tags: ["youtube", "seo", "content", "thumbnails"],
      authorName: "CreatorStack",
      authorHandle: "creatorstack",
      githubUrl: "https://github.com/creatorstack/youtube-seo-skill",
      githubStars: 1840,
      license: "MIT",
      compatibleAgents: ["Antigravity", "Claude Code", "Gemini CLI"],
      pricingModel: "free",
      priceUsd: 0,
      trustScore: 97,
      trustGrade: "A+",
      securityFlags: [
        {
          severity: "info",
          rule: "Markdown Knowledge Skill",
          detail: "Pure SKILL.md + rubric templates; zero network or shell side effects.",
        },
      ],
      installCount: 11250,
      ratingAvg: 4.6,
      ratingCount: 41,
      isFeatured: false,
      isVerified: false,
      readmeMarkdown: `# YouTube SEO & Growth Auditor

Structured \`SKILL.md\` pack for creators and marketing teams.

## Modes
1. **Single-Video Deep Dive:** Hook pacing + title/thumbnail CTR pairing.
2. **Channel Audit:** Packaging consistency and audience persona alignment.
3. **Competitor Gap Analysis:** Outlier video breakdown.`,
      installCommands: {
        Antigravity: "git clone --depth 1 https://github.com/creatorstack/youtube-seo-skill.git ~/.gemini/config/skills/youtube-seo-skill",
        "Claude Code": "npx skills add creatorstack/youtube-seo-skill --agent claude-code",
        "Gemini CLI": "npx skills add creatorstack/youtube-seo-skill --agent gemini-cli",
      },
      createdAt: "2026-11-10T14:00:00Z",
      updatedAt: "2026-11-20T16:45:00Z",
    },
    {
      id: "lst-saas-artifact",
      slug: "production-saas-launch-blueprint",
      name: "Production SaaS Launch Blueprint",
      tagline: "Multi-agent artifact kit: Stripe billing, Auth0/Clerk RBAC, and deployment checklists.",
      description:
        "Curated artifact bundle containing battle-tested architecture prompts, database migrations, webhook idempotency specs, and Playwright smoke test templates.",
      itemType: "artifact",
      category: "Business & SaaS",
      tags: ["saas", "stripe", "architecture", "artifact"],
      authorName: "IndieShip",
      authorHandle: "indieship",
      githubUrl: "https://github.com/indieship/saas-launch-artifacts",
      githubStars: 2670,
      license: "Commercial",
      compatibleAgents: ["Antigravity", "Claude Code", "Cursor", "Codex"],
      pricingModel: "free",
      priceUsd: 0,
      trustScore: 94,
      trustGrade: "A",
      securityFlags: [
        {
          severity: "info",
          rule: "Template Artifacts",
          detail: "Markdown specs and TypeScript starter templates verified clean.",
        },
      ],
      installCount: 3410,
      ratingAvg: 4.8,
      ratingCount: 37,
      isFeatured: false,
      isVerified: true,
      readmeMarkdown: `# Production SaaS Launch Blueprint

Stop rebuilding billing webhooks and auth middleware from scratch.

## Included Artifacts
- \`billing-idempotency.md\` agent spec
- \`multi-tenant-rls.sql\` schema blueprint
- \`launch-qa-workflow.md\` pre-flight checklist`,
      installCommands: {
        Antigravity: "git clone --depth 1 https://github.com/indieship/saas-launch-artifacts.git ~/.gemini/config/skills/saas-launch-artifacts",
        Cursor: "git clone --depth 1 https://github.com/indieship/saas-launch-artifacts.git .cursor/rules/saas-launch-artifacts",
      },
      createdAt: "2026-11-12T10:15:00Z",
      updatedAt: "2026-11-24T09:30:00Z",
    },
    {
      id: "lst-security-guard",
      slug: "agent-security-guardrails-plugin",
      name: "Agent Security & Secret Guardrails",
      tagline: "Blocks accidental .env leaks, dangerous shell commands, and prompt-injection sinks.",
      description:
        "Drop-in plugin combining pre-execution hook scripts and policy rules to keep autonomous coding agents from reading secrets or running destructive commands.",
      itemType: "plugin",
      category: "Security & Compliance",
      tags: ["security", "hooks", "secrets", "guardrails"],
      authorName: "ShieldAI",
      authorHandle: "shieldai",
      githubUrl: "https://github.com/shieldai/agent-guardrails",
      githubStars: 7190,
      license: "MIT",
      compatibleAgents: ["Antigravity", "Claude Code", "Cursor", "Codex", "Windsurf"],
      pricingModel: "free",
      priceUsd: 0,
      trustScore: 96,
      trustGrade: "A+",
      securityFlags: [
        {
          severity: "info",
          rule: "Open-Source Hook Audit",
          detail: "Pre-tool hook inspects command strings locally; zero outbound network calls.",
        },
      ],
      installCount: 28740,
      ratingAvg: 4.9,
      ratingCount: 94,
      isFeatured: false,
      isVerified: true,
      readmeMarkdown: `# Agent Security & Secret Guardrails

Protect your local machine and repos when running autonomous coding agents.

## Protections
- Blocks reads/prints of \`.env\`, \`id_rsa\`, and AWS credential files
- Flags \`curl | bash\` and recursive deletes outside project root
- Logs every blocked action for review`,
      installCommands: {
        Antigravity: "git clone --depth 1 https://github.com/shieldai/agent-guardrails.git ~/.gemini/config/skills/agent-guardrails",
        "Claude Code": "npx skills add shieldai/agent-guardrails --agent claude-code",
        Cursor: "npx skills add shieldai/agent-guardrails --agent cursor",
      },
      createdAt: "2026-10-18T15:00:00Z",
      updatedAt: "2026-11-28T20:00:00Z",
    },
  ],
  reviews: [
    {
      id: "rev-1",
      listingId: "lst-superpowers",
      authorName: "Aarav M.",
      rating: 5,
      comment: "Cut our agent's broken refactor rate in half. The test-first gate actually works.",
      createdAt: "2026-11-22T10:00:00Z",
    },
    {
      id: "rev-2",
      listingId: "lst-github-mcp",
      authorName: "Elena K.",
      rating: 5,
      comment: "One-line install into Claude Code & Antigravity. Saves me 20 minutes per PR review.",
      createdAt: "2026-11-24T13:45:00Z",
    },
    {
      id: "rev-3",
      listingId: "lst-remotion-pro",
      authorName: "Marcus T.",
      rating: 5,
      comment: "Worth every dollar. Generated our entire Product Hunt demo reel in one afternoon.",
      createdAt: "2026-11-27T17:15:00Z",
    },
  ],
  adSlots: [
    {
      id: "slot-feed-1",
      name: "Catalog Native Card",
      placement: "feed",
      mode: "sponsor",
      sponsorTitle: "Creator Studio — Earn 70% Revenue Share",
      sponsorTagline:
        "Publish or claim your AI skills, MCP servers & plugins on Skilly Store and earn 70% on verified installs via UPI or PayPal.",
      sponsorCta: "Open Creator Studio",
      sponsorUrl: "/creator",
      sponsorBadge: "Creator Program",
      impressions: 0,
      clicks: 0,
      monthlyPriceUsd: 0,
      estimatedCpmUsd: 6,
    },
    {
      id: "slot-sidebar-1",
      name: "Storefront AdSense Unit",
      placement: "sidebar",
      mode: "adsense",
      sponsorTitle: "Google AdSense Display Unit",
      sponsorTagline:
        "Automatically displays live AdSense ads on the storefront once NEXT_PUBLIC_ADSENSE_CLIENT_ID is set.",
      sponsorCta: "Learn More",
      sponsorUrl: "/company",
      sponsorBadge: "AdSense",
      impressions: 0,
      clicks: 0,
      monthlyPriceUsd: 0,
      estimatedCpmUsd: 4,
    },
    {
      id: "slot-detail-1",
      name: "Detail Page Partner Card",
      placement: "detail",
      mode: "sponsor",
      sponsorTitle: "LUPIX AI — Hands-On GenAI, ML & Cyber Security Training",
      sponsorTagline:
        "Build production AI agents, MCP workflows & secure full-stack apps with live mentorship and real industry projects.",
      sponsorCta: "Explore Programs",
      sponsorUrl: "https://nikhiluttam.github.io/LUPIX-AI/",
      sponsorBadge: "LUPIX AI",
      impressions: 0,
      clicks: 0,
      monthlyPriceUsd: 0,
      estimatedCpmUsd: 6,
    },
    {
      id: "slot-install-sponsor",
      name: "5s Package Prep Sponsor",
      placement: "install",
      mode: "sponsor",
      sponsorTitle: "LUPIX AI — Hands-On AI & Agent Engineering Cohort",
      sponsorTagline:
        "Master LLMs, MCP Servers, RAG & Cyber Security with live industry projects & mentorship (Direct Sponsor Slot — replaceable from Admin Dashboard).",
      sponsorCta: "Explore LUPIX AI",
      sponsorUrl: "https://nikhiluttam.github.io/LUPIX-AI/",
      sponsorBadge: "Direct Sponsor",
      impressions: 0,
      clicks: 0,
      monthlyPriceUsd: 0,
      estimatedCpmUsd: 6,
    },
  ],
  orders: [
    {
      id: "ord-1001",
      listingId: "lst-remotion-pro",
      listingName: "Cinematic Video & Remotion Pro Pack",
      buyerEmail: "founder@launchkit.dev",
      amountUsd: 19,
      platformFeeUsd: 2.85,
      creatorPayoutUsd: 16.15,
      createdAt: "2026-11-28T11:20:00Z",
    },
    {
      id: "ord-1002",
      listingId: "lst-postgres-mcp",
      listingName: "Postgres Read-Only Analyst MCP",
      buyerEmail: "ops@metricflow.io",
      amountUsd: 12,
      platformFeeUsd: 1.8,
      creatorPayoutUsd: 10.2,
      createdAt: "2026-11-29T16:40:00Z",
    },
    {
      id: "ord-1003",
      listingId: "lst-saas-artifact",
      listingName: "Production SaaS Launch Blueprint",
      buyerEmail: "dev@buildfast.co",
      amountUsd: 9,
      platformFeeUsd: 1.35,
      creatorPayoutUsd: 7.65,
      createdAt: "2026-11-30T08:10:00Z",
    },
  ],
  trafficEvents: [
    {
      id: "trf-seed-1",
      eventType: "page_view",
      path: "/",
      sessionId: "seed-ses-1",
      referrer: "Direct",
      deviceType: "desktop",
      browser: "Chrome",
      timestamp: "2026-11-29T09:15:00Z",
    },
    {
      id: "trf-seed-2",
      eventType: "item_view",
      path: "/items/superpowers-engineering-skill",
      slug: "superpowers-engineering-skill",
      sessionId: "seed-ses-1",
      referrer: "Direct",
      deviceType: "desktop",
      browser: "Chrome",
      timestamp: "2026-11-29T09:16:00Z",
    },
    {
      id: "trf-seed-3",
      eventType: "install",
      path: "/items/superpowers-engineering-skill",
      slug: "superpowers-engineering-skill",
      sessionId: "seed-ses-1",
      referrer: "Direct",
      deviceType: "desktop",
      browser: "Chrome",
      timestamp: "2026-11-29T09:17:00Z",
    },
    {
      id: "trf-seed-4",
      eventType: "page_view",
      path: "/",
      sessionId: "seed-ses-2",
      referrer: "google.com",
      deviceType: "mobile",
      browser: "Safari",
      timestamp: "2026-11-30T14:10:00Z",
    },
    {
      id: "trf-seed-5",
      eventType: "search",
      path: "/",
      query: "mcp",
      sessionId: "seed-ses-2",
      referrer: "google.com",
      deviceType: "mobile",
      browser: "Safari",
      timestamp: "2026-11-30T14:11:00Z",
    },
    {
      id: "trf-seed-6",
      eventType: "item_view",
      path: "/items/github-pr-reviewer-mcp",
      slug: "github-pr-reviewer-mcp",
      sessionId: "seed-ses-2",
      referrer: "google.com",
      deviceType: "mobile",
      browser: "Safari",
      timestamp: "2026-11-30T14:12:00Z",
    },
    {
      id: "trf-seed-7",
      eventType: "install",
      path: "/items/github-pr-reviewer-mcp",
      slug: "github-pr-reviewer-mcp",
      sessionId: "seed-ses-2",
      referrer: "google.com",
      deviceType: "mobile",
      browser: "Safari",
      timestamp: "2026-11-30T14:13:00Z",
    },
  ],
  users: [],
};
