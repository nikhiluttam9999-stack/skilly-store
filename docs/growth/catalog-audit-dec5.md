# Skilly Store Catalog Audit — December 5, 2026

- **Source audited (read-only):** `data/store-db.json`
- **Last sync (`syncMeta`):** `2026-12-05T00:47:53.648Z` (`lastSyncAdded: 150`, `lastSyncScanned: 2,315`, `lastSyncSource: "github-action"`)
- **Total listings:** **2,296** across **15 categories** (up by **600** listings since the Dec 2 `04:13Z` snapshot)

---

## 1. Snapshot Summary (All 2,296 Listings)

| Metric | Breakdown |
| :--- | :--- |
| **By `itemType`** | `mcp`: **1,149** \| `skill`: **646** \| `plugin`: **263** \| `artifact`: **238** |
| **Device Compatibility** | **689** Mobile Ready (`laptop-and-mobile`, incl. **21** Remote HTTP MCPs) \| **1,607** Laptop Only (`laptop-only`) |
| **Trust Grades** | `A+`: **2,294** \| `A`: **2** (`postgres-safe-analyst-mcp` 92, `production-saas-launch-blueprint` 94) |
| **Verification & Stars** | **431** `isVerified: true` \| **3** `isFeatured: true` \| **1,609** with `0` GitHub stars (`70.1%`) |

### New Additions Breakdown (`createdAt > 2026-12-02T04:15:00Z` — 600 items)
- **Types:** `mcp`: 467 | `skill`: 131 | `plugin`: 1 | `artifact`: 1
- **Device Compatibility:** **102** Mobile Ready | **498** Laptop Only
- **Trust Grade:** 600 / 600 `A+` (score 95)
- **Zero-star share:** **420 / 600** (`70.0%`) — mostly bullet-parsed entries without GitHub API star enrichment

---

## 2. 15 Standout A+ / A Verified Extensions for the 30-Day LinkedIn Calendar

All 15 slugs below are verified present in `data/store-db.json` with `isVerified: true` and clean taglines. URL pattern: `https://skilly-store.vercel.app/items/<slug>`.

### A. Newest High-Star Auto-Synced Standouts (Dec 2–5 Batches)

| Slug | Name | Type | Category | Stars | Trust | Device Tier | Why Spotlight |
| :--- | :--- | :--- | :--- | ---: | :--- | :--- | :--- |
| `datamodel-code-generator-datamodel-code-generator` | Datamodel Code Generator | `skill` | Engineering & DevOps | 4,070 | **A+** (95) | Mobile Ready | Generates Pydantic v2, dataclasses, and TypedDict from OpenAPI/JSON Schema/GraphQL. |
| `deadinternetstudios-100x-engineer-skill` | 100x Engineer Skill | `skill` | Coding Rules & Artifacts | 3,954 | **A+** (95) | Mobile Ready | Turns prompts into formally verified, production-ready code (built by ex-Cursor engineer). |
| `mixelpixx-kicad-mcp-server` | KiCAD MCP Server | `mcp` | Design, Video & 3D | 3,670 | **A+** (95) | Laptop Only | Hardware/PCB design spotlight: connects LLMs directly to KiCAD EDA workflows. |
| `mcpjam-inspector` | Inspector | `mcp` | Security & Compliance | 2,361 | **A+** (95) | Laptop Only | Testing & evaluation platform to chat, inspect, and debug MCP servers and apps. |
| `doobidoo-mcp-memory-service` | Mcp Memory Service | `mcp` | Databases & SQL | 2,184 | **A+** (95) | Laptop Only | Open-source persistent memory + knowledge graph for LangGraph, CrewAI, AutoGen, and Claude. |

### B. Mobile Ready Spotlight Picks (`laptop-and-mobile` — 689 total)

| Slug | Name | Type | Category | Stars | Trust | Device Tier | Why Spotlight |
| :--- | :--- | :--- | :--- | ---: | :--- | :--- | :--- |
| `anthropics-skills` | Skills | `skill` | AI & Agents | 203,094 | **A+** (95) | Mobile Ready | Official Anthropic open repository for portable `SKILL.md` agent skills. |
| `addyosmani-agent-skills` | Agent Skills | `skill` | Coding Rules & Artifacts | 121,789 | **A+** (95) | Mobile Ready | Production-grade engineering skills for AI coding agents by Addy Osmani. |
| `pbakaus-impeccable` | Impeccable | `skill` | Design, Video & 3D | 120,100 | **A+** (95) | Mobile Ready | Design vocabulary and critique/audit skill that catches generic AI UI slop before shipping. |
| `blader-humanizer` | Humanizer | `skill` | Marketing & Growth | 75,759 | **A+** (95) | Mobile Ready | Removes AI-writing tells directly inside mobile or desktop AI chats — high LinkedIn appeal. |
| `upstash-context7` | Context7 | `mcp` | Data & Analytics | 65,739 | **A+** (95) | Mobile Ready | Flagship **Remote HTTP MCP** delivering up-to-date library docs across desktop & mobile clients. |

### C. Laptop Only Developer Power Tools (`laptop-only` — 1,607 total)

| Slug | Name | Type | Category | Stars | Trust | Device Tier | Why Spotlight |
| :--- | :--- | :--- | :--- | ---: | :--- | :--- | :--- |
| `n8n-io-n8n` | N8n | `mcp` | Cloud & Infrastructure | 212,735 | **A+** (95) | Laptop Only | Fair-code workflow automation platform with native AI & 400+ integrations. |
| `chromedevtools-chrome-devtools-mcp` | Chrome Devtools Mcp | `mcp` | Browser & Web Automation | 60,059 | **A+** (95) | Laptop Only | Official Chrome DevTools MCP giving coding agents live browser inspection & debugging. |
| `github-github-mcp-server` | Github Mcp Server | `mcp` | Engineering & DevOps | 34,895 | **A+** (95) | Laptop Only | GitHub's official MCP server for repos, PRs, issues, and CI workflows. |
| `jarrodwatts-claude-hud` | Claude Hud | `plugin` | Engineering & DevOps | 29,337 | **A+** (95) | Laptop Only | Real-time Claude Code HUD plugin showing context usage, active tools, and subagent progress. |
| `postgres-safe-analyst-mcp` | Postgres Read-Only Analyst MCP | `mcp` | Data & Analytics | 5,400 | **A** (92) | Laptop Only | Read-only SQL schema inspection & slow-query analysis with zero write risk (`A` grade contrast). |

*(Additional high-signal verified backups already referenced in growth drafts: `superpowers-engineering-skill` [14,800★, A+ 98], `agent-security-guardrails-plugin` [7,190★, A+ 96], `patrickjs-awesome-cursorrules` [41,208★, A+ 95], `github-pr-reviewer-mcp` [38,400★, A+ 96], `production-saas-launch-blueprint` [2,670★, A 94], `garrytan-gstack` [143,172★, A+ 95].)*

---

## 3. Quality, Noise & Metadata Gaps (New ~600 Items + Carried-Over Issues)

### Improvements Observed Since Dec 2
- The earlier **19×3 Anthropic `githubUrl` duplicates** and broken YAML block-scalar descriptions (`">"` / `"|-"`) were cleaned up (`anthropic-academy-guide-skill-1585`, `anthropic-claude-api-skill-1589`, and `anthropic-discernment-nudge-skill-1590` now have clean taglines).
- In the **600 new items**, there are **0** HTML tags, **0** HTML entities, **0** broken badge fragments, **0** raw URLs in taglines, and **0** leading punctuation prefixes.

### Remaining Issues in the New 600 Items
1. **1 Duplicate `githubUrl` Group (4× copies):**
   - `https://github.com/ananddtyagi/gif-creator-mcp/tree/main` was added **4 times** across Dec 3–5 (`ananddtyagi-gif-creator-mcp-main`, `-1905`, `-2044`, `-2186`) — exact same root cause as the earlier `/tree/main` `seenKeys` regex mismatch in `scripts/harvest-catalog.mjs`.
2. **6 Short Descriptions / Taglines (`< 25` chars):**
   - 4× `ananddtyagi-gif-creator-mcp-main*` (`"Create GIFs from videos."`, 24 chars)
   - `cipi-sh-api` (`"Cipi API integration"`, 20 chars)
   - `luochang212-dive-into-langgraph` (`"LangGraph 1.0 Tutorial"`, 22 chars)
3. **5 Inline Backticks & 7 Non-ASCII/Chinese-Heavy Taglines:**
   - 5 new taglines retain raw markdown backticks.
   - 7 new items have predominantly Chinese/non-ASCII descriptions (e.g., `aa0101181514-tw-legal-rag`, `serennity007-awesome-stock-quant-skills`, `muqian-sun-xiangsu-mcp-plus`, `lyl101010-antigravity-codex-monitor`, `theplannerivan-planners-proposal`) — fine for global reach, but avoid for English-only LinkedIn posts unless translated.
4. **Metadata & Classification Gaps:**
   - **70% zero-star rate (420 / 600):** Bullet-list entries without GitHub API star lookup default to `githubStars: 0`, under-ranking legitimate tools in popularity sorts.
   - **600 / 600 generic `readmeMarkdown`:** Every auto-synced item (and 2,269 / 2,296 overall) has a 5-line generated placeholder README instead of fetched `README.md` / `SKILL.md` content.
   - **Type/category mismatches in high-star new items:**
     - `ryze-ai-adgent-open-seo-mcp-claude-skills` (11,065★) and `ryze-ai-adgent-marketing-engineering-skills` (8,775★) are typed `mcp` despite being Claude Skills bundles.
     - `software-mansion-argent` (3,295★) is typed `skill` despite its tagline opening with `"MCP server for AI agents..."`.
     - `borghei-claude-skills` (1,271★) is typed `mcp` and categorized `Security & Compliance` despite being `"411 AI skills, 16 agents..."`.
   - **Brand-safety caution for LinkedIn:** Exclude `gary23w-f-ck-data-brokers` (4,317★) from LUPIX AI social posts due to profanity in the slug/name (`F Ck Data Brokers`), and exclude `morluto-rea` (485,707★) until its star count is independently verified.

### Carried-Over Legacy Items Still Present in `store-db.json` (Worth Cleaning Later)
- **3 broken Glama badge taglines:** `wewoc-garmin-local-archive`, `alexdlaird-amazon-orders-mcp`, `agenticfabriq-mnemiq` (truncated `"](https://glama.ai/..."` fragments).
- **8 raw URLs in taglines** (3 Glama badges + 5 Discord/web URLs) and **19 Anthropic skill slugs** still carrying `-1585`..`-1603` numeric suffixes.
