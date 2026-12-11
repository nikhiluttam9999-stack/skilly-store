---
name: skilly-security-audit
description: Search security-scanned AI Skills and MCP servers from Skilly Store, inspect trust grades and SHA-256 digests, and audit SKILL.md or public GitHub repos with Scanner v2 before installing.
---

# Skilly Store Security Audit & Discovery

Use the connected `skilly-store` MCP tools whenever the user asks to discover AI extensions, verify an unfamiliar `SKILL.md` or MCP repo, or pull curated starter packs.

## Workflow

1. **Discover audited extensions**: Call `search_extensions` with `minGrade: "A"` (or `"A+"`) and optional `agent` / `itemType` filters to locate vetted packages.
2. **Verify before installing**: Call `inspect_extension` with the extension `slug` to check `trustGrade`, `trustScore`, `securityFlags`, `contentSha256`, and license details.
3. **Audit raw manifests or public repos**:
   - Paste untrusted markdown or JSON into `audit_skill_content` to check for pipe-to-shell commands, credential-path access, prompt-injection overrides, zero-width Unicode steganography, and npm install hooks.
   - Pass a public `owner/repo` or GitHub URL to `fetch_public_github_repo` to retrieve and audit `SKILL.md`/`README.md` directly without needing a user PAT.
4. **Recommend packs**: Call `get_starter_pack` to show curated A+ team bundles and 1-command CLI installs (`npx skilly-store add <slug>`).
