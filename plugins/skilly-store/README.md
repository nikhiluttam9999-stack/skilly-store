# Skilly Store Plugin

Connect Claude directly to the Skilly Store remote MCP service to search 2,732+ audited AI Skills, MCP integrations, plugins, and IDE rules by LUPIX AI.

## Included Tools
1. **Catalog Search** — Search audited extensions by keyword, extension format, target client, or minimum Trust Grade (`A+`, `A`, `B`).
2. **Extension Inspector** — Read full extension documentation, static safety flags, content SHA-256 digests, and license information.
3. **Manifest Auditor** — Screen pasted markdown or manifest text across 12 deterministic safety rules.
4. **Public Repository Auditor** — Retrieve and audit documentation from public GitHub repositories without requiring a personal token.
5. **Starter Pack Explorer** — Browse curated A+ starter packs for common agent workflows.

## Data Handling and Privacy
- Only the explicit search queries, extension slugs, public `owner/repo` identifiers, or text snippets passed into a tool call are sent to the Skilly Store remote MCP service.
- Local files, private repositories, and user tokens are never read, collected, or retained by this plugin.
- [Documentation](https://skilly-store.vercel.app/mcp)
- [Privacy Policy](https://skilly-store.vercel.app/privacy)
- [Terms of Service](https://skilly-store.vercel.app/terms)
- [MIT License](LICENSE)
