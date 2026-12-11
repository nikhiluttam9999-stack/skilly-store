# Skilly Store

A Google Play Store-style marketplace and directory for **AI Agent Skills (`SKILL.md`), Plugins (`plugin.json`), MCP Servers (`mcp.json`), and Prompt Artifacts**.

## Features
- **Clean Storefront (`/`)**: Search and filter by extension type (`skill`, `plugin`, `mcp`, `artifact`) and compatible AI tool (`Antigravity`, `Claude Code`, `Cursor`, `Gemini CLI`, `Codex`, `Windsurf`).
- **Hosted Remote MCP Server (`https://skilly-store.vercel.app/api/mcp`)**: Streamable-HTTP MCP connector (`search_extensions`, `inspect_extension`, `audit_skill_content`, `fetch_public_github_repo`, `get_starter_pack`) with OAuth 2.1 PKCE support (`?oauth=required`) and 1-click Cursor / VS Code / Claude setup ([docs](https://skilly-store.vercel.app/mcp)).
- **Claude Code & Antigravity Plugin**: Install natively via `/plugin marketplace add nikhiluttam9999-stack/skilly-store` -> `/plugin install skilly-store@skilly-store`.
- **On-Platform Install & Direct Download (`/items/[slug]`)**: One-click install inside Skilly Store, direct package downloads (`/api/items/[slug]/download`), Scanner v2 safety scan scores ([source](src/lib/security-scanner.ts)), documentation viewer, and community reviews.
- **Built-In Traffic & Analytics Tracking (`/dashboard`)**: Tracks page views, unique visitor sessions, item conversion rates (views → installs), top search queries, referrers, device breakdown, daily traffic trends, and CSV/JSON export.
- **Developer Console (`/submit`)**: Import public GitHub repositories (`https://github.com/owner/repo`) to auto-extract `README.md`, `SKILL.md`, `plugin.json`, and `mcp.json`, run static security checks, and publish.

## Privacy, Legal & Support
- **Publisher**: LUPIX AI ([https://skilly-store.vercel.app/company](https://skilly-store.vercel.app/company))
- **Documentation**: [https://skilly-store.vercel.app/mcp](https://skilly-store.vercel.app/mcp)
- **Privacy Policy**: [https://skilly-store.vercel.app/privacy](https://skilly-store.vercel.app/privacy)
- **Terms of Service**: [https://skilly-store.vercel.app/terms](https://skilly-store.vercel.app/terms)
- **Support**: `hello@lupixai.com`
- **License**: MIT ([LICENSE](LICENSE))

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
