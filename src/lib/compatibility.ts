import { ListingSummary } from "./types";

export type DeviceCompatibilityTier = "laptop-and-mobile" | "laptop-only";
export type ViewerDevice = "laptop" | "mobile";

export interface DeviceCompatibilityInfo {
  tier: DeviceCompatibilityTier;
  mobileCompatible: boolean;
  laptopCompatible: boolean;
  shortBadge: string;
  runtimeLabel: string;
  laptopSummary: string;
  mobileSummary: string;
  platforms: string[];
}

const LOCAL_ONLY_KEYWORDS =
  /\b(docker|dockerfile|kubernetes|k8s|kubectl|terraform|ansible|playwright|puppeteer|selenium|chromium|chrome devtools|chrome-devtools|headless browser|browser automation|ffmpeg|xcode|ios simulator|android studio|adb|applescript|cuda|nvidia|gpu|localhost|127\.0\.0\.1|filesystem|file system|local file|bash|zsh|powershell|terminal|shell command|tmux|ssh|sqlite|postgres|postgresql|mysql|mongodb|redis|stdio|uvx|npx\s+-y|homebrew|brew install|git clone|pytest|jest|vitest|eslint|vscode|ide plugin|hook|subagent|filesystem access)\b/i;

const REMOTE_MCP_KEYWORDS =
  /\b(remote mcp|streamable[- ]http|sse endpoint|hosted mcp|cloud mcp|oauth mcp|context7|mcp\.context7)\b/i;

const LOCAL_ONLY_CATEGORIES = new Set([
  "Browser & Web Automation",
  "Databases & SQL",
  "Cloud & Infrastructure",
  "Testing & QA",
]);

/**
 * Classifies whether a Skilly Store listing works strictly on Laptop / Desktop
 * development environments or also on Mobile devices (mobile AI apps / remote HTTP).
 */
export function getDeviceCompatibility(
  item: Pick<
    ListingSummary,
    "itemType" | "category" | "name" | "tagline" | "description" | "tags"
  >
): DeviceCompatibilityInfo {
  const haystack = `${item.name} ${item.tagline} ${item.description} ${item.category} ${(item.tags || []).join(" ")}`;

  // 1. IDE Plugins / Hooks always require a Desktop IDE or local CLI
  if (item.itemType === "plugin") {
    return {
      tier: "laptop-only",
      mobileCompatible: false,
      laptopCompatible: true,
      shortBadge: "Laptop Only",
      runtimeLabel: "Desktop IDE Plugin",
      laptopSummary:
        "Runs natively on Laptop & Desktop (macOS, Windows, Linux) inside supported coding IDEs and CLIs.",
      mobileSummary:
        "Not directly installable on Mobile phones — plugins require a desktop IDE/CLI environment. Save or open this link on your laptop.",
      platforms: ["macOS", "Windows", "Linux"],
    };
  }

  // 2. MCP Servers normally require a local stdio Node/Python/Docker host unless explicitly remote HTTP
  if (item.itemType === "mcp") {
    const isRemoteCapable =
      REMOTE_MCP_KEYWORDS.test(haystack) &&
      !LOCAL_ONLY_CATEGORIES.has(item.category);

    if (isRemoteCapable) {
      return {
        tier: "laptop-and-mobile",
        mobileCompatible: true,
        laptopCompatible: true,
        shortBadge: "Laptop & Mobile",
        runtimeLabel: "Remote HTTP MCP + Local CLI",
        laptopSummary:
          "Works on Laptop & Desktop via local CLI or remote MCP configuration.",
        mobileSummary:
          "Mobile Compatible via remote/hosted HTTP MCP connector in supported mobile or web AI apps — no local terminal needed.",
        platforms: ["macOS", "Windows", "Linux", "Mobile / Web MCP"],
      };
    }

    return {
      tier: "laptop-only",
      mobileCompatible: false,
      laptopCompatible: true,
      shortBadge: "Laptop Only",
      runtimeLabel: "Local MCP Host (CLI / Stdio)",
      laptopSummary:
        "Compatible with Laptop & Desktop (macOS, Windows, Linux) using a local MCP client (Cursor, Claude Code, Antigravity, Gemini CLI).",
      mobileSummary:
        "Requires a Laptop or Desktop running Node.js, Python, or Docker to host the local MCP server (only reachable from mobile via SSH or remote host).",
      platforms: ["macOS", "Windows", "Linux"],
    };
  }

  // 3. Skills (SKILL.md) & Artifacts (.cursorrules / prompts)
  const needsLocalRuntime =
    LOCAL_ONLY_CATEGORIES.has(item.category) ||
    LOCAL_ONLY_KEYWORDS.test(haystack);

  if (needsLocalRuntime) {
    return {
      tier: "laptop-only",
      mobileCompatible: false,
      laptopCompatible: true,
      shortBadge: "Laptop Only",
      runtimeLabel: "Laptop CLI / Local Workspace",
      laptopSummary:
        "Full support on Laptop & Desktop (macOS, Windows, Linux) alongside your local codebase, terminal tools, or browser.",
      mobileSummary:
        "Designed for Laptop / Desktop workspaces because it depends on local terminal commands, project files, databases, or browser tools.",
      platforms: ["macOS", "Windows", "Linux"],
    };
  }

  return {
    tier: "laptop-and-mobile",
    mobileCompatible: true,
    laptopCompatible: true,
    shortBadge: "Laptop & Mobile",
    runtimeLabel: "Markdown / Prompt Ready",
    laptopSummary:
      "Works seamlessly on Laptop & Desktop coding agents (Antigravity, Claude Code, Cursor, Gemini CLI, Codex, Windsurf).",
    mobileSummary:
      "Mobile Ready — copy or download the SKILL.md / prompt instructions to use directly inside mobile AI apps (Claude, Gemini, ChatGPT) on Android & iOS.",
    platforms: ["macOS", "Windows", "Linux", "Android & iOS AI Apps"],
  };
}

/**
 * Best-effort client-side viewport + UA detection to tailor compatibility hints
 * after hydration without causing SSR mismatches.
 */
export function detectViewerDevice(): ViewerDevice {
  if (typeof window === "undefined") return "laptop";
  const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
  const isMobileUa = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
    ua
  );
  return isMobileUa || window.innerWidth < 768 ? "mobile" : "laptop";
}
