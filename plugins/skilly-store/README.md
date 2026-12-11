# Skilly Store Plugin

Connect Claude directly to **Skilly Store** (`https://skilly-store.vercel.app/api/mcp`) — an open catalog and security scanner for 2,732+ AI Skills (`SKILL.md`), MCP servers, plugins, and IDE rules by **LUPIX AI**.

## What This Plugin Does
- **Zero local code execution:** Connects strictly via remote Streamable-HTTP MCP (`https://skilly-store.vercel.app/api/mcp`) and includes the `skilly-security-audit` skill instructions (`skills/skilly-security-audit/SKILL.md`).
- **5 Read-Only MCP Tools:**
  1. `search_extensions` — Search audited extensions by keyword, format, AI client, or minimum Trust Grade (`A+`, `A`, `B`).
  2. `inspect_extension` — Retrieve full documentation (`SKILL.md`/README), Scanner v2 flags, `contentSha256` digest, and license details.
  3. `audit_skill_content` — Run 12 deterministic Scanner v2 static & prompt-injection checks on pasted `SKILL.md`, `README`, or `package.json` text.
  4. `fetch_public_github_repo` — Fetch and scan public GitHub repo `SKILL.md` / `README.md` documentation without needing a user GitHub token.
  5. `get_starter_pack` — Browse curated A+ Starter Packs and CLI install commands.

## Data Sent & Privacy
- Only the explicit search queries, extension slugs, public GitHub `owner/repo` paths, or raw manifest text passed into a tool call are sent to `https://skilly-store.vercel.app/api/mcp`.
- No local files, environment variables, private GitHub repositories, or user credentials are collected or stored by this plugin.
- **Privacy Policy:** [https://skilly-store.vercel.app/privacy](https://skilly-store.vercel.app/privacy)
- **Terms:** [https://skilly-store.vercel.app/terms](https://skilly-store.vercel.app/terms)
- **Documentation:** [https://skilly-store.vercel.app/mcp](https://skilly-store.vercel.app/mcp)
- **Support:** `hello@lupixai.com`
- **License:** MIT ([LICENSE](LICENSE))
