# Skilly Store — 30-Day Organic Traffic & Creator-Acquisition Playbook

**Platform:** Skilly Store (`https://skilly-store.vercel.app/`) by **LUPIX AI**  
**Analytics & Monetization Console:** `/dashboard` (tracks page views, unique visitors, searches, item views → installs/downloads conversion %, referrers, device breakdown, CSV/JSON export, and AdSense / direct sponsor slots across `feed`, `sidebar`, and `detail` placements).  
**Technical SEO Baseline:** Dynamic `sitemap.xml` (covering `/`, `/submit`, `/login`, 15 category URLs, and 1,734+ `/items/[slug]` pages), `robots.txt`, and per-item OpenGraph/Twitter metadata.

---

## 1. 30-Day Week-by-Week Execution Plan

### Week 1 (Days 1–7): Launch, Indexing & Early Signal
- **Day 1 — Search Engine Verification:** Submit `https://skilly-store.vercel.app/sitemap.xml` to **Google Search Console** and **Bing Webmaster Tools**. Inspect 5 top `/items/[slug]` URLs and 3 category URLs (`/?category=AI+%26+Agents`, `/?category=Engineering+%26+DevOps`, `/?category=Security+%26+Compliance`) to verify live rendering and metadata.
- **Day 2 — LinkedIn Launch (LUPIX AI + Founder):** Publish Post 1 (Launch Announcement) on LUPIX AI + Founder Profile (`linkedin-lupix-ai-launch.md`).
- **Day 3 — X Launch Thread + Show HN:** Publish the X thread in the morning; post Show HN during US morning hours (8:00–10:30 AM ET) and stay active in comments for 4+ hours.
- **Day 4 — LinkedIn Carousel:** Publish Post 2 (9-slide Problem/Solution PDF carousel) on LUPIX AI.
- **Day 5 — `r/ClaudeAI` Launch Post:** Share the Claude-focused breakdown and collect missing skill/plugin requests.
- **Day 6 — Product Hunt Launch:** Ship Product Hunt listing with full 5-image gallery and Maker First Comment; link from LUPIX AI and X.
- **Day 7 — Week 1 Analytics Audit (`/dashboard`):** Export traffic CSV from `/dashboard`. Identify top 10 search queries with zero/few results and top 10 highest-converting item pages.

### Week 2 (Days 8–14): Creator Acquisition & Ecosystem Loops
- **Days 8–10 — High-Star Creator Outreach (Batch 1: 30 creators):** Reach out to maintainers of the top MCP servers, `SKILL.md` repos, and `.cursorrules` packs already indexed on Skilly Store (see templates in Section 2). Goal: 10+ creators verify/share their `/items/[slug]` link or add a "Listed on Skilly Store" badge to their GitHub README.
- **Day 11 — `r/cursor` Post:** Share the Cursor-focused post highlighting rules, security packs, and MCP filters.
- **Day 12 — LinkedIn Spotlight Post (Post 3):** Publish the "6 A+-Graded Skills & MCPs" post linking directly to `/items/[slug]` pages.
- **Days 13–14 — `r/LocalLLaMA` Post + Creator Follow-ups:** Post the local/open-source agent security & MCP index breakdown; send gentle 1-touch follow-up to creators who didn't respond.

### Week 3 (Days 15–21): SEO Content Clusters & Category Authority
- **Days 15–17 — Publish 3 Cornerstone Comparison/Roundup Guides** (hosted on LUPIX AI blog / LinkedIn Articles / Dev.to / Hashnode with canonical or deep links back to Skilly Store category & item pages):
  1. *"Top 15 Verified MCP Servers for Coding Agents (2026)"*
  2. *"SKILL.md vs. .cursorrules vs. MCP: Which Agent Extension Should You Use?"*
  3. *"How to Audit Third-Party AI Agent Skills & MCPs Before Running Them Locally"*
- **Days 18–19 — Mid-Tier Creator Outreach (Batch 2: 40 creators):** Target rising GitHub repos (100–2,000 stars) discovered by the 6-hour `harvest-catalog.mjs` sync—these maintainers are actively looking for early users and share listings at a much higher rate than mega-repos.
- **Days 20–21 — Category Gap Fill:** Review user-submitted category suggestions and `/dashboard` `topSearches`; curate or import 20–30 high-demand tools via `/submit`.

### Week 4 (Days 22–30): Conversion Optimization & Monetization Readiness
- **Days 22–24 — Funnel & Listing Cleanup:** Check `/dashboard` `topItems` for pages with high `views` but low `conversionPct`. Improve taglines, verify README formatting, and spotlight high-converting A+ items in the featured rotation.
- **Days 25–27 — Community Distribution Round 2:** Share a "30-Day Most Installed Agent Skills & MCPs" data-backed post on LinkedIn (LUPIX AI) and X using real anonymized install/search trends from `/dashboard`.
- **Days 28–30 — AdSense & Direct Sponsor Prep:** Run the AdSense readiness check (Section 4), configure `NEXT_PUBLIC_ADSENSE_CLIENT_ID` on `feed`/`sidebar`/`detail` slots, and send first 5 warm direct-sponsor pitches to AI devtool startups using real 30-day traffic numbers.

---

## 2. Creator Outreach Templates (Opt-In, Non-Spammy)

> **Golden Rule:** Never auto-spam GitHub Issues with generic templates. Only open a friendly GitHub Discussion (preferred) or send a personalized email/LinkedIn/X DM when the creator genuinely benefits—and give them a direct link to their live listing plus an easy way to update or remove it.

### Template A: GitHub Discussion / Email (For Already-Indexed Repo Owners)

**Subject:** Listed `[Repo Name]` on Skilly Store (Trust Grade `[Grade]`) — quick link & badge

```text
Hi [Creator Name / Handle],

I’m with the team at LUPIX AI—we recently launched Skilly Store (https://skilly-store.vercel.app/), a free, Play Store-style directory for 1,734+ verified AI agent skills, MCP servers, plugins, and coding rules.

Your project **[Repo Name]** is indexed and currently holds a **[A+ / A]** Trust Grade from our static security scan:
→ https://skilly-store.vercel.app/items/[slug]

We sync metadata from GitHub every 6 hours so stars, docs, and install commands stay current, and every listing links directly back to your repository.

Two quick things—zero obligation:
1. If anything on your listing (category, tagline, compatible agents) needs tweaking, let me know or re-import via https://skilly-store.vercel.app/submit and we'll update it right away.
2. If you’d like to point users to a clean install/trust-checked page, you’re welcome to add a badge to your README (snippet below).

Thanks for building open tooling for the agent ecosystem!

Best,
[Your Name]
LUPIX AI / Skilly Store
```

**Optional README Badge Markdown (Include only if they want it):**
```markdown
[![Listed on Skilly Store](https://img.shields.io/badge/Skilly%20Store-Verified%20Listing-2563eb)](https://skilly-store.vercel.app/items/[slug])
```

### Template B: Short X / LinkedIn DM (For Emerging Repo Creators, 100–2k Stars)

```text
Hey [Name] — saw [Repo Name] on GitHub and really liked how you handled [specific detail from their README/SKILL.md].

We indexed it on Skilly Store (free directory for AI agent skills/MCPs by LUPIX AI) with a link straight back to your repo: https://skilly-store.vercel.app/items/[slug]

Let me know if you want to adjust the compatible agents or category tags—or if you have other skills/MCPs you want listed via /submit!
```

### Template C: Inviting New Creators Not Yet Listed

```text
Hi [Name],

Really impressed by [Repo Name]—developers looking for [category, e.g., Browser & Web Automation] extensions for [Claude Code / Cursor] keep searching for something like this.

We run Skilly Store (https://skilly-store.vercel.app/), a free directory of 1,734+ AI agent skills, MCPs, and plugins synced with GitHub every 6 hours. If you'd like extra discovery for [Repo Name], you can paste your GitHub URL at https://skilly-store.vercel.app/submit and it auto-builds the listing (including README/SKILL.md docs and static security trust grade) in ~10 seconds.

No fees or lock-in—just trying to make great open-source agent tools easier to find.
```

---

## 3. SEO Content Clusters (Mapped to Live Storefront & Sitemap)

Skilly Store already generates a dynamic `sitemap.xml` covering `/` + 15 categories + 1,734+ `/items/[slug]` pages. To capture high-intent organic search traffic, build content clusters around **4 core pillars** that internally link back to category URLs and top `/items/[slug]` listings:

### Cluster 1: Extension Format & "How-To" Searches (High Top-of-Funnel Volume)
- **Target Keywords:** `best SKILL.md examples`, `what is mcp.json`, `how to install MCP server in Claude Code`, `best cursorrules for Next.js TypeScript`
- **Target Landing Pages:**
  - `/?category=Coding+Rules+%26+Artifacts`
  - `/items/anthropics-skills`, `/items/anthropic-skill-creator-skill-1598`, `/items/anthropic-mcp-builder-skill-1595`
- **Content Pieces:**
  - *"SKILL.md Explained: How Agent Skills Work Across Claude Code, Antigravity & Codex"*
  - *"The Complete Guide to `.cursorrules` in 2026 (With Verified Templates)"*

### Cluster 2: Agent-Specific Tooling Stacks (High Conversion Intent)
- **Target Keywords:** `best Claude Code plugins`, `top Cursor MCP servers`, `Gemini CLI MCP tools`, `Windsurf agent skills`
- **Target Landing Pages:**
  - Storefront filtered views + featured `/items/[slug]` pages (`jarrodwatts-claude-hud`, `yishentu-claudian`, `patrickjs-awesome-cursorrules`, `google-gemini-gemini-cli`)
- **Content Pieces:**
  - *"7 Essential Claude Code Plugins & MCPs That Actually Save Tokens"*
  - *"Best MCP Servers for Cursor & Windsurf Developers"*

### Cluster 3: Category & Use-Case Roundups (15 Categories = 15 Landing Angles)
Prioritize the highest-commercial-intent categories first:
1. **Engineering & DevOps** (113 items) — `github-pr-reviewer-mcp`, `superpowers-engineering-skill`, `jarrodwatts-claude-hud`
2. **Browser & Web Automation** (100 items) — `chromedevtools-chrome-devtools-mcp`, `d4vinci-scrapling`, `nateherkai-scroll-craft`
3. **Security & Compliance** (67 items) — `agent-security-guardrails-plugin`, `florianbruniaux-claude-code-ultimate-guide`, `matank001-cursor-security-rules`
4. **Databases & SQL** (63 items) & **Cloud & Infrastructure** (91 items) — `n8n-io-n8n`, `ruvnet-ruflo`
5. **Data & Analytics** (132 items) & **Search & Research** (152 items) — `upstash-context7`

### Cluster 4: Trust, Security & Auditing (Differentiator / Linkbait)
- **Target Keywords:** `are MCP servers safe`, `AI agent prompt injection security`, `audit Claude Code plugin security`
- **Target Pages:** `/submit` + `/items/agent-security-guardrails-plugin` + `/items/matank001-cursor-security-rules`
- **Content Piece:** *"What Static Security Checks Catch in 1,700+ Public Agent Skills & MCPs"* (publish original findings from the catalog audit—high potential for HN, Reddit, and engineering newsletter backlinks).

---

## 4. Traffic Milestones for AdSense & Direct Sponsorships

Track every metric below inside `/dashboard` (`TrafficAnalyticsSummary`) and export weekly snapshots via `/api/analytics/export`.

### 30-Day Traffic & Engagement Milestones

| Milestone Window | Target Page Views | Target Unique Visitors | Item View → Install/Download Rate | Creator Submissions (`/submit`) | Key Trigger Unlocked |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Days 1–7 (Launch)** | 3,000 – 5,000 | 1,200 – 2,000 | 6% – 10% | 15+ new repos | Search Console indexed; baseline CTR measured |
| **Days 8–14 (Creator Loop)** | 8,000 – 12,000 (cum.) | 3,500 – 5,500 (cum.) | 8% – 12% | 40+ cumulative | 10+ GitHub README backlinks live |
| **Days 15–21 (SEO Clusters)** | 15,000 – 22,000 (cum.) | 6,500 – 10,000 (cum.) | 10% – 14% | 75+ cumulative | Organic Google impressions growing daily |
| **Days 22–30 (Monetization)** | **25,000 – 35,000 / mo** | **10,000 – 15,000 / mo** | **12%+** | **100+ cumulative** | Ready for AdSense + first Direct Sponsors |

### Google AdSense Readiness Checklist
Before applying for or enabling live `NEXT_PUBLIC_ADSENSE_CLIENT_ID` across `feed`, `sidebar`, and `detail` slots:
- [ ] **Organic & Direct Mix:** Ensure traffic isn't 100% single-day spike; maintain steady daily visitors over 14+ days (`dailyTrend` in `/dashboard`).
- [ ] **Rich Content on Every Indexed Page:** Confirm top `/items/[slug]` pages have clean, readable descriptions and rendered `README.md` / `SKILL.md` (no thin/empty `<` or `>-` taglines on featured/sitemap-prioritized items).
- [ ] **Policy Pages Live:** Add lightweight footer links for `/privacy`, `/terms`, and `/about` (LUPIX AI contact info) before submitting the domain for AdSense review—this is one of the most common reasons developer directories get rejected on first review.
- [ ] **Non-Intrusive Ad Density:** Keep AdSense slots strictly to the existing `feed`, `sidebar`, and `detail` `AdSlotCard` placements so core search and install buttons stay above the fold.

### Direct Sponsorship Playbook (Higher RPM Than AdSense)
Because Skilly Store targets high-intent AI engineers and tool builders, **direct sponsorships on `/dashboard` (`mode: "sponsor"`)** will outperform display AdSense early on:
- **Ideal Direct Sponsors:** AI code editors, vector/managed databases, API doc platforms, agent sandboxing/observability startups, LLM inference providers, and DevOps SaaS tools.
- **Suggested Starting Packages (Once at 10k+ Monthly Unique Visitors):**
  - **Feed Sponsor Card (`feed` placement):** Featured native card in main storefront grid — `$250–$450 / month`
  - **Item Detail Sponsor (`detail` placement):** Shown alongside install commands on 1,734+ high-intent item pages — `$350–$600 / month`
  - **Sidebar + Newsletter/LinkedIn Bundle (`sidebar` + LUPIX AI spotlight):** `$500–$850 / month`
- **How to Pitch:** Export real impressions, clicks, CTR, and top search categories from `/dashboard` (`adSlots` + `topSearches`) and offer a 14-day pilot with transparent CTR reporting.
