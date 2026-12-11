---
name: skilly-security-audit
description: Search vetted AI Skills and MCP integrations on Skilly Store, inspect trust grades and SHA-256 digests, and audit skill markdown manifests or public repositories.
---

# Skilly Store Security Audit and Discovery

Use the connected `skilly-store` MCP tools whenever the user asks to discover AI extensions, inspect an unfamiliar skill manifest or public repository, or browse curated starter packs.

## Workflow

1. **Discover vetted extensions**: Call `search_extensions` with `minGrade: "A"` or `"A+"` and optional `agent` or `itemType` filters to locate catalog entries.
2. **Verify extension metadata**: Call `inspect_extension` with the extension `slug` to review `trustGrade`, `trustScore`, `securityFlags`, `contentSha256`, and license details.
3. **Audit text or public repositories**:
   - Pass pasted markdown or manifest text to `audit_skill_content` to screen for instruction-override patterns, invisible zero-width characters, risky lifecycle hooks, or unsafe command patterns.
   - Pass a public `owner/repo` identifier to `fetch_public_github_repo` to retrieve and audit its documentation without requiring a user token.
4. **Browse curated bundles**: Call `get_starter_pack` to list audited A+ starter packs and inspect included catalog items.
