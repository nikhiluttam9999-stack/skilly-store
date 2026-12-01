# Skilly Store

A Google Play Store-style marketplace and directory for **AI Agent Skills (`SKILL.md`), Plugins (`plugin.json`), MCP Servers (`mcp.json`), and Prompt Artifacts**.

## Features
- **Clean Storefront (`/`)**: Search and filter by extension type (`skill`, `plugin`, `mcp`, `artifact`) and compatible AI tool (`Antigravity`, `Claude Code`, `Cursor`, `Gemini CLI`, `Codex`, `Windsurf`).
- **On-Platform Install & Direct Download (`/items/[slug]`)**: One-click install inside Skilly Store, direct package downloads (`/api/items/[slug]/download`), safety/security scan scores, documentation viewer, and community reviews.
- **Built-In Traffic & Analytics Tracking (`/dashboard`)**: Tracks page views, unique visitor sessions, item conversion rates (views → installs), top search queries, referrers, device breakdown, daily traffic trends, and CSV/JSON export.
- **Developer Console (`/submit`)**: Import public GitHub repositories (`https://github.com/owner/repo`) to auto-extract `README.md`, `SKILL.md`, `plugin.json`, and `mcp.json`, run static security checks, and publish.
- **Monetization & AdSense Console (`/dashboard`)**: Manage Google AdSense vs. direct sponsor slots, impressions/clicks/CTR, and catalog verification.

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Deploying via GitHub + Vercel
1. Push this repository to GitHub (`git push -u origin main`).
2. Import the repository on **Vercel** (zero-config Next.js support).
3. Optional environment variables:
   - `NEXT_PUBLIC_ADSENSE_CLIENT_ID` (your `ca-pub-...` Google AdSense ID)
   - `GITHUB_TOKEN` (for higher GitHub API rate limits on `/submit`)
4. For persistent cloud database storage in production, provision Postgres (e.g., Supabase or Neon) using `docs/schema.sql`.
