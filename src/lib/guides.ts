export interface GuideSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface GuideTable {
  caption: string;
  headers: string[];
  rows: string[][];
}

export interface GuideFaq {
  question: string;
  answer: string;
}

export interface GuideLink {
  label: string;
  href: string;
  note: string;
}

export interface EditorialGuide {
  slug: string;
  title: string;
  description: string;
  category: string;
  publishedAt: string;
  updatedAt: string;
  readMinutes: number;
  authorName: string;
  authorRole: string;
  keywords: string[];
  keyTakeaways: string[];
  sections: GuideSection[];
  comparisonTable?: GuideTable;
  featuredItems: GuideLink[];
  faqs: GuideFaq[];
}

export const GUIDES: EditorialGuide[] = [
  {
    slug: "best-mcp-servers-for-coding-agents-2026",
    title: "Best Verified MCP Servers for Claude Code, Cursor & Antigravity (2026)",
    description:
      "A practical comparison of top verified Model Context Protocol (MCP) servers for documentation lookup, browser debugging, PostgreSQL analysis, GitHub PR reviews, and workflow automation.",
    category: "MCP Servers",
    publishedAt: "2026-12-01",
    updatedAt: "2026-12-05",
    readMinutes: 6,
    authorName: "Er. Nikhil Uttam",
    authorRole: "Founder & Lead Instructor, LUPIX AI",
    keywords: [
      "best MCP servers 2026",
      "Model Context Protocol",
      "Claude Code MCP",
      "Cursor MCP servers",
      "Antigravity MCP",
      "Context7 MCP",
    ],
    keyTakeaways: [
      "MCP (Model Context Protocol) standardizes how coding agents access external docs, live browsers, databases, and repositories without custom glue scripts.",
      "Choose remote HTTP MCPs like Context7 when you want cross-device Laptop & Mobile support with zero local Node.js runtime.",
      "Isolate local stdio MCP servers—especially browser automation and SQL tools—using read-only roles and static security checks before installation.",
    ],
    sections: [
      {
        heading: "Why MCP Servers Became the Standard Agent Layer",
        paragraphs: [
          "Early AI coding tools forced every editor and CLI to maintain separate integrations for GitHub, Postgres, Playwright, and third-party API documentation. Model Context Protocol (MCP) replaces those one-off wrappers with one structured JSON-RPC interface.",
          "Across Skilly Store's 1,149+ verified MCP listings, teams consistently see the biggest productivity boost in five categories: fresh library docs, live browser DevTools inspection, pull request context, read-safe database analytics, and workflow orchestration.",
        ],
      },
      {
        heading: "Top 5 Verified MCP Servers Worth Installing First",
        paragraphs: [
          "Every server below carries an A+ or A Trust Grade in Skilly Store's static check and works across Antigravity, Claude Code, Cursor, Gemini CLI, Codex, and Windsurf.",
        ],
        bullets: [
          "Context7 (Data & Analytics): Injects up-to-date, version-specific SDK and framework docs into context—eliminating deprecated API hallucinations. Classified Laptop & Mobile via remote HTTP MCP support.",
          "Chrome DevTools MCP (Browser & Web Automation): Streams DOM state, console errors, network failures, and layout metrics directly into your coding session so UI fixes can be verified automatically (Laptop Only).",
          "GitHub & PR Reviewer MCP (Engineering & DevOps): Pulls PR diffs, review threads, and CI run logs directly into your local workspace for grounded code review (Laptop Only).",
          "Postgres Safe Analyst MCP (Databases & SQL): Exposes read-only schema inspection and analytical queries while blocking accidental destructive writes (Laptop Only).",
          "n8n Workflow MCP (Cloud & Infrastructure): Connects coding agents to 400+ SaaS triggers and automated backend pipelines without brittle custom webhooks (Laptop Only).",
        ],
      },
      {
        heading: "Security Checklist Before Connecting Any MCP",
        paragraphs: [
          "Because MCP servers execute tool calls on behalf of your model, inspect three items on any listing before copying its mcp.json config: least-privilege API scopes, whether shell execution is exposed, and whether credentials are isolated inside environment variables rather than hardcoded in arguments.",
        ],
      },
    ],
    comparisonTable: {
      caption: "Top Verified MCP Servers Compared",
      headers: ["MCP Server", "Primary Job", "Device Support", "Trust Grade"],
      rows: [
        ["Context7", "Version-accurate library docs", "Laptop & Mobile", "A+"],
        ["Chrome DevTools MCP", "Live console, DOM & network audit", "Laptop Only", "A+"],
        ["GitHub PR Reviewer MCP", "PR diffs, comments & CI triage", "Laptop Only", "A+"],
        ["Postgres Safe Analyst MCP", "Read-safe SQL schema & analytics", "Laptop Only", "A"],
        ["n8n", "400+ app workflow automation", "Laptop Only", "A+"],
      ],
    },
    featuredItems: [
      {
        label: "Context7 MCP",
        href: "/items/upstash-context7",
        note: "Mobile Ready · Live library docs inside agent context",
      },
      {
        label: "Chrome DevTools MCP",
        href: "/items/chromedevtools-chrome-devtools-mcp",
        note: "Laptop Only · Real browser debugging for coding agents",
      },
      {
        label: "Postgres Safe Analyst MCP",
        href: "/items/postgres-safe-analyst-mcp",
        note: "Laptop Only · Read-safe SQL inspection",
      },
    ],
    faqs: [
      {
        question: "Which AI tools work with Skilly Store MCP servers?",
        answer:
          "Verified MCP listings on Skilly Store support Antigravity, Claude Code, Cursor, Gemini CLI, Codex, and Windsurf using standard stdio or remote streamable-HTTP configurations.",
      },
      {
        question: "Can MCP servers run on mobile phones?",
        answer:
          "Local stdio MCP servers that spawn Node.js, Python, or Docker require a Laptop or Desktop host. Remote HTTP/SSE MCP servers (21+ on Skilly Store, such as Context7) can connect directly from supported mobile and web AI apps.",
      },
    ],
  },
  {
    slug: "skill-md-vs-cursorrules-vs-mcp",
    title: "SKILL.md vs. .cursorrules vs. MCP vs. Plugins: Which Format Should You Use?",
    description:
      "Clear engineering guide explaining the differences between Agent Skills (SKILL.md), Coding Artifacts (.cursorrules), MCP Servers, and IDE Plugins across modern AI assistants.",
    category: "Architecture",
    publishedAt: "2026-12-01",
    updatedAt: "2026-12-05",
    readMinutes: 5,
    authorName: "Er. Tarun Srivastava",
    authorRole: "Co-Founder & AI Engineer, LUPIX AI",
    keywords: [
      "SKILL.md vs cursorrules",
      "MCP vs Agent Skills",
      "IDE plugin vs MCP",
      "AI coding agent extensions",
    ],
    keyTakeaways: [
      "Use SKILL.md for reusable step-by-step workflows and domain playbooks that agents trigger on demand.",
      "Use .cursorrules / Artifacts for persistent repository conventions like naming, folder architecture, and styling rules.",
      "Use MCP Servers whenever the agent needs live external tools or data (APIs, databases, browsers), and Plugins for IDE-native UI hooks.",
    ],
    sections: [
      {
        heading: "Why Four Different Extension Formats Exist",
        paragraphs: [
          "As AI coding workflows matured across Antigravity, Claude Code, Cursor, Gemini CLI, Codex, and Windsurf, teams discovered that prompts alone cannot replace live API integrations—and heavy plugins aren't needed for simple style conventions.",
          "Skilly Store organizes its 2,296+ catalog into four distinct formats so you pick the lightest reliable mechanism for each job.",
        ],
      },
      {
        heading: "How Each Format Fits Into Your Stack",
        paragraphs: [
          "A well-structured engineering workspace usually combines at least two layers rather than cramming everything into one file:",
        ],
        bullets: [
          "Agent Skills (SKILL.md — 646+ listings): Modular instruction folders loaded dynamically when a task matches their description—ideal for TDD workflows, design reviews, or documentation authoring.",
          "Coding Rules & Artifacts (.cursorrules — 238+ listings): Always-on project guardrails telling the editor how your codebase handles TypeScript types, Next.js App Router, testing, and security checks.",
          "MCP Servers (mcp.json — 1,149+ listings): Executable tool servers giving agents structured read/write access to GitHub, Chrome DevTools, Postgres, n8n, or live library docs.",
          "Plugins (plugin.json — 263+ listings): Deep editor/CLI extensions adding telemetry HUDs, lifecycle hooks, subagent orchestration, and real-time guardrails.",
        ],
      },
    ],
    comparisonTable: {
      caption: "AI Agent Extension Formats Compared",
      headers: ["Format", "Best Used For", "Execution Context", "Typical Device Fit"],
      rows: [
        ["SKILL.md", "Task playbooks & workflows", "Loaded into prompt context", "Laptop & Mobile"],
        ["Artifact / .cursorrules", "Repo style & framework rules", "Workspace system rules", "Laptop & Mobile"],
        ["MCP Server", "Live APIs, DBs & browser tools", "Stdio local or remote HTTP", "Laptop Only (mostly)"],
        ["IDE Plugin", "HUDs, hooks & guardrails", "Local IDE / CLI runtime", "Laptop Only"],
      ],
    },
    featuredItems: [
      {
        label: "Superpowers Engineering Skill",
        href: "/items/superpowers-engineering-skill",
        note: "SKILL.md · Disciplined TDD and planning workflow",
      },
      {
        label: "Awesome Cursorrules",
        href: "/items/patrickjs-awesome-cursorrules",
        note: "Artifact · Battle-tested framework rule templates",
      },
      {
        label: "Claude HUD",
        href: "/items/jarrodwatts-claude-hud",
        note: "Plugin · Real-time token & subagent telemetry",
      },
    ],
    faqs: [
      {
        question: "Can I use SKILL.md files outside Claude Code or Antigravity?",
        answer:
          "Yes. Because SKILL.md files are plain Markdown instructions, you can load or paste portable workflow skills into Cursor, Gemini CLI, Codex, Windsurf, or mobile AI chat apps.",
      },
      {
        question: "Do I need both .cursorrules and an MCP server?",
        answer:
          "Often yes: repository rules guide how code is written, while MCP servers supply real-time facts such as current library docs or browser console logs.",
      },
    ],
  },
  {
    slug: "mobile-vs-laptop-ai-agent-tools",
    title: "Mobile-Ready vs. Laptop-Only AI Agent Extensions: Complete Compatibility Guide",
    description:
      "Learn which AI skills, prompts, and remote MCP servers run natively on Android & iOS versus which plugins, Docker tools, and stdio MCPs require a Laptop or Desktop.",
    category: "Device Compatibility",
    publishedAt: "2026-12-03",
    updatedAt: "2026-12-05",
    readMinutes: 5,
    authorName: "Er. Nikhil Uttam",
    authorRole: "Founder & Lead Instructor, LUPIX AI",
    keywords: [
      "mobile AI skills",
      "laptop vs mobile MCP server",
      "Android iOS Claude skills",
      "Skilly Store device compatibility",
    ],
    keyTakeaways: [
      "689+ extensions on Skilly Store are Mobile Ready—meaning they work on both Laptop IDEs and Mobile AI apps without a local terminal.",
      "1,607+ extensions are Laptop Only because they depend on local Node.js/Python stdio servers, Docker containers, local databases, or desktop browser instances.",
      "Skilly Store auto-detects your device and includes a preview toggle on every listing so mobile visitors can copy a link to open later on their laptop.",
    ],
    sections: [
      {
        heading: "Why Device Compatibility Labels Prevent Wasted Setup",
        paragraphs: [
          "More developers now browse AI tools from their phone during commutes or meetings, then try to activate an extension right away. Without explicit runtime boundaries, users end up trying to run a Chrome DevTools MCP or Docker-based database inspector on iOS or Android.",
          "To eliminate guesswork, Skilly Store classifies every catalog listing into Laptop & Mobile versus Laptop Only based on package format, runtime dependencies, and workspace requirements.",
        ],
      },
      {
        heading: "What Runs Cleanly on Mobile vs. Laptop",
        paragraphs: [
          "Use the Device filter on the homepage (All Devices · Laptop · Mobile Ready) or inspect any item's Device & Platform Compatibility panel:",
        ],
        bullets: [
          "Mobile Ready (689 listings): Pure SKILL.md methodology skills (475), rule templates/artifacts (193), and remote HTTP/SSE MCP connectors (21) usable directly in mobile AI clients.",
          "Laptop Only (1,607 listings): Native IDE plugins (263), stdio MCP servers requiring npx/uvx/Docker (1,128), and skills tightly coupled to local repositories, Playwright, Xcode, or local SQL servers (216).",
        ],
      },
    ],
    comparisonTable: {
      caption: "Skilly Store Device Compatibility Breakdown",
      headers: ["Extension Type", "Mobile Ready Count", "Laptop Only Count", "Main Mobile Limitation"],
      rows: [
        ["Agent Skills (SKILL.md)", "475", "171", "Local shell/repo skills need desktop"],
        ["MCP Servers", "21", "1,128", "Stdio servers require local runtime"],
        ["IDE Plugins", "0", "263", "Hook directly into desktop IDEs"],
        ["Coding Artifacts", "193", "45", "Project-CLI packs need local workspace"],
      ],
    },
    featuredItems: [
      {
        label: "Anthropic Agent Skills",
        href: "/items/anthropics-skills",
        note: "Laptop & Mobile · Portable skill authoring reference",
      },
      {
        label: "Understand Anything",
        href: "/items/egonex-ai-understand-anything",
        note: "Laptop & Mobile · Visual codebase knowledge graphs",
      },
      {
        label: "Scrapling",
        href: "/items/d4vinci-scrapling",
        note: "Laptop Only · Local Python/Node browser scraping",
      },
    ],
    faqs: [
      {
        question: "How can I use a Mobile Ready skill on Android or iOS?",
        answer:
          "Sign in on Skilly Store, click Install on any Laptop & Mobile skill or artifact, and use the 'Copy for Mobile AI App' button to paste the structured instructions directly into Claude, Gemini, or ChatGPT mobile apps.",
      },
      {
        question: "Can Laptop Only MCP servers ever be accessed from a phone?",
        answer:
          "Only indirectly—for example by running the MCP host on your laptop or cloud VM and connecting over SSH, remote desktop, or an authenticated remote tunnel.",
      },
    ],
  },
  {
    slug: "how-to-audit-ai-agent-skills-security",
    title: "How to Audit Third-Party AI Agent Skills & MCPs Before Running Them (Trust Grades)",
    description:
      "Cybersecurity checklist for auditing community SKILL.md files, MCP servers, and coding rules against prompt injection, secret leakage, and unsafe shell sinks.",
    category: "Security & Compliance",
    publishedAt: "2026-12-03",
    updatedAt: "2026-12-05",
    readMinutes: 6,
    authorName: "Mr. Atul Anand",
    authorRole: "Technical Mentor & Security Specialist, LUPIX AI",
    keywords: [
      "AI agent security audit",
      "MCP server security",
      "prompt injection skills",
      "Skilly Store Trust Grade",
    ],
    keyTakeaways: [
      "Unvetted community skills and MCP configs can expose .env secrets, run destructive shell pipes (curl | bash), or smuggle prompt injections.",
      "Every Skilly Store listing displays a static security scan Trust Grade (A+ through C) and highlights detected risk flags before you download.",
      "Pair static review with defensive runtime guardrails plugins to block accidental credential exposure inside active sessions.",
    ],
    sections: [
      {
        heading: "Why Copy-Pasting Random Agent Configs Is Risky",
        paragraphs: [
          "Unlike passive blog snippets, agent skills and MCP servers operate with permissions to read local source repositories, access environment tokens, and invoke system commands. Treating third-party agent instructions as harmless text creates real blind spots for engineering teams.",
        ],
      },
      {
        heading: "What Skilly Store's Static Trust Check Inspects",
        paragraphs: [
          "Whenever an extension is harvested from GitHub or imported via /submit, Skilly Store runs deterministic static checks across README, SKILL.md, plugin.json, and mcp.json manifests to surface transparent Trust Grades (A+ to C):",
        ],
        bullets: [
          "Sensitive Secret Paths: Detects suspicious references to .env files, SSH keys, cloud credentials, or token exfiltration URLs.",
          "Unsafe Execution Sinks: Flags raw curl-to-shell pipes, eval chains, unpinned post-install hooks, or destructive filesystem commands.",
          "Prompt-Injection Patterns: Checks for hidden instruction overrides or obfuscated payloads attempting to hijack model behavior.",
        ],
      },
    ],
    featuredItems: [
      {
        label: "Agent Security & Secret Guardrails",
        href: "/items/agent-security-guardrails-plugin",
        note: "Trust Grade A+ · Blocks .env leaks & risky shell commands",
      },
      {
        label: "Cursor Security Rules",
        href: "/items/matank001-cursor-security-rules",
        note: "Trust Grade A+ · Hardens AI-generated application code",
      },
      {
        label: "Gstack",
        href: "/items/garrytan-gstack",
        note: "Trust Grade A+ · Disciplined review & safety checks",
      },
    ],
    faqs: [
      {
        question: "Does an A+ Trust Grade replace human code review?",
        answer:
          "No. Static Trust Grades flag known risky manifest patterns automatically, so you should still review source repositories and restrict secret scopes before granting write or production database access.",
      },
    ],
  },
  {
    slug: "creator-revenue-share-monetize-ai-skills",
    title: "How Open-Source Creators Earn 70% Revenue Share on Skilly Store Without Paywalls",
    description:
      "Learn how maintainers claim indexed GitHub repositories via skilly-verify, connect UPI or PayPal payouts in Creator Studio, and earn 70% on verified installs.",
    category: "Creator Economy",
    publishedAt: "2026-12-05",
    updatedAt: "2026-12-05",
    readMinutes: 4,
    authorName: "Er. Nikhil Uttam",
    authorRole: "Founder & Lead Instructor, LUPIX AI",
    keywords: [
      "monetize AI skills",
      "MCP creator revenue share",
      "UPI PayPal developer payouts",
      "Skilly Creator Studio",
    ],
    keyTakeaways: [
      "Open-source creators earn 70% of attributed Direct Sponsor & Ad Pool value on verified extension installs—while keeping tools 100% free for users.",
      "Claim any existing GitHub listing instantly by adding skilly-verify:<your-handle> to your repo README or via quick Admin review at /creator.",
      "Withdrawals support both UPI (India) and PayPal (Global) once your balance crosses $10.00 USD.",
    ],
    sections: [
      {
        heading: "Keep Extensions Free—Reward Maintainers Fairly",
        paragraphs: [
          "Most developers hesitate to pay upfront subscriptions for single MCP servers or SKILL.md files, which leaves open-source authors unrewarded. Skilly Store solves this with an AdSense-safe 5-second Direct Sponsor Security Check during package prep—funding a 70% Creator / 30% Platform split.",
        ],
      },
      {
        heading: "3 Steps to Activate Creator Revenue Sharing",
        paragraphs: [
          "Every payout action and install credit is deduplicated (once per user per 24 hours, with creator self-installs excluded) inside Upstash Redis:",
        ],
        bullets: [
          "1. Sign up or sign in at /creator (or publish directly at /submit for automatic verification).",
          "2. Add `skilly-verify:<your-handle>` anywhere in your GitHub repository README or description to verify an already-synced extension instantly.",
          "3. Save your UPI ID or PayPal email and track qualified installs, gross pool value, and your 70% balance in real time.",
        ],
      },
    ],
    featuredItems: [
      {
        label: "Open Creator Studio",
        href: "/creator",
        note: "Claim extensions & configure UPI or PayPal payouts",
      },
      {
        label: "Publish a GitHub Repo",
        href: "/submit",
        note: "Auto-import and verify ownership in 10 seconds",
      },
    ],
    faqs: [
      {
        question: "How is Creator Revenue Share protected from fake clicks?",
        answer:
          "Only authenticated users trigger install credits, creator self-installs are excluded, and Redis enforces a strict 24-hour deduplication lock per user and extension.",
      },
    ],
  },
  {
    slug: "top-devops-browser-security-agent-stacks",
    title: "Production AI Agent Stacks for DevOps, Design & Full-Stack Teams (2026)",
    description:
      "Curated role-based bundles combining verified Skills, MCP servers, Plugins, and Coding Rules for backend DevOps, frontend debugging, and UI/video teams.",
    category: "Workflow Stacks",
    publishedAt: "2026-12-05",
    updatedAt: "2026-12-05",
    readMinutes: 5,
    authorName: "Er. Tarun Srivastava",
    authorRole: "Co-Founder & AI Engineer, LUPIX AI",
    keywords: [
      "best AI coding agent stack",
      "DevOps agent tools",
      "Remotion AI video plugin",
      "LUPIX AI workflows",
    ],
    keyTakeaways: [
      "Equipping an agent cleanly works best in role-based 3-piece stacks: 1 Coding Rule/Skill + 1 Live MCP + 1 Security/Telemetry Plugin.",
      "Frontend & UI builders pair Impeccable with Chrome DevTools MCP and Awesome Cursorrules.",
      "Backend & DevOps engineers pair Superpowers Engineering Skill with GitHub PR Reviewer MCP and Postgres Safe Analyst MCP.",
    ],
    sections: [
      {
        heading: "Stop Installing Random Extensions—Build Role Stacks",
        paragraphs: [
          "Installing 20 overlapping extensions bloats your context window and slows down tool selection. Instead, engineering teams trained by LUPIX AI consistently get better results by assembling focused 3-extension stacks per role.",
        ],
        bullets: [
          "Full-Stack TypeScript / Next.js Stack: Awesome Cursorrules + Context7 MCP + Chrome DevTools MCP.",
          "Backend & Database Stack: Superpowers Engineering Skill + GitHub PR Reviewer MCP + Postgres Safe Analyst MCP.",
          "Security-Hardened Team Stack: Cursor Security Rules + Agent Security & Secret Guardrails + Claude HUD.",
          "Design & Product Media Stack: Impeccable + Ai Setup + Cinematic Video & Remotion Pro Pack.",
        ],
      },
    ],
    featuredItems: [
      {
        label: "Impeccable",
        href: "/items/pbakaus-impeccable",
        note: "Design & UI critique skill (Laptop & Mobile)",
      },
      {
        label: "Cinematic Video & Remotion Pro Pack",
        href: "/items/cinematic-video-remotion-pack",
        note: "Code-driven 60fps product launch videos",
      },
      {
        label: "Gemini CLI",
        href: "/items/google-gemini-gemini-cli",
        note: "Open-source terminal AI workflow agent",
      },
    ],
    faqs: [
      {
        question: "Does LUPIX AI offer hands-on training in building these stacks?",
        answer:
          "Yes. LUPIX AI (based in Kanpur, India, and serving learners globally) delivers practical training in Generative AI, Machine Learning, Cyber Security, and Full-Stack Engineering alongside building Skilly Store.",
      },
    ],
  },
];

export function getGuideBySlug(slug: string): EditorialGuide | null {
  return GUIDES.find((g) => g.slug === slug) || null;
}
