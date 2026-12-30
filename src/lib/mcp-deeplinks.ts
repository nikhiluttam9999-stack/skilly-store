function encodeBase64Utf8(str: string): string {
  if (typeof window !== "undefined" && typeof window.btoa === "function") {
    const bytes = new TextEncoder().encode(str);
    let binary = "";
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    return window.btoa(binary);
  }
  return Buffer.from(str, "utf8").toString("base64");
}

export interface McpClientConfig {
  type?: "http";
  url?: string;
  headers?: Record<string, string>;
  command?: string;
  args?: string[];
}

export function extractMcpServerConfig(opts: {
  slug: string;
  siteOrigin: string;
  installCommands?: Record<string, string>;
  readmeMarkdown?: string;
}): { name: string; config: McpClientConfig; isRemoteHttp: boolean } {
  const { slug, siteOrigin, installCommands, readmeMarkdown } = opts;
  const shortName = slug.replace(/[^a-zA-Z0-9_-]+/g, "-").slice(0, 32) || "skilly-mcp";
  const cmdsText = Object.values(installCommands || {}).join("\n") + "\n" + (readmeMarkdown || "");

  // Detect GitHub's official remote MCP URL or other explicit remote MCP endpoints
  if (cmdsText.includes("https://api.githubcopilot.com/mcp")) {
    return {
      name: "github",
      isRemoteHttp: true,
      config: {
        type: "http",
        url: "https://api.githubcopilot.com/mcp",
        headers: { Authorization: "Bearer YOUR_GITHUB_PAT" },
      },
    };
  }

  // Detect npx package install command
  const allCmds = Object.values(installCommands || {});
  for (const cmd of allCmds) {
    const npxMatch = cmd.match(/npx\s+-y\s+([^\s"']+)/);
    if (npxMatch && !npxMatch[1].includes("skilly-store")) {
      return {
        name: shortName,
        isRemoteHttp: false,
        config: {
          command: "npx",
          args: ["-y", npxMatch[1]],
        },
      };
    }
  }

  return {
    name: "skilly-store",
    isRemoteHttp: true,
    config: {
      type: "http",
      url: `${siteOrigin.replace(/\/+$/, "")}/api/mcp`,
    },
  };
}

export function buildCursorDeeplink(name: string, config: McpClientConfig): string {
  const cursorPayload = config.url
    ? { url: config.url, ...(config.headers ? { headers: config.headers } : {}) }
    : { command: config.command, args: config.args || [] };
  const b64 = encodeBase64Utf8(JSON.stringify(cursorPayload));
  return `cursor://anysphere.cursor-deeplink/mcp/install?name=${encodeURIComponent(name)}&config=${encodeURIComponent(b64)}`;
}

export function buildVsCodeDeeplink(name: string, config: McpClientConfig): string {
  const vscodePayload = config.url
    ? {
        name,
        type: "http",
        url: config.url,
        ...(config.headers ? { headers: config.headers } : {}),
      }
    : {
        name,
        command: config.command,
        args: config.args || [],
      };
  return `vscode:mcp/install?${encodeURIComponent(JSON.stringify(vscodePayload))}`;
}

export const CLAUDE_CONNECTORS_SETTINGS_URL = "https://claude.ai/settings/connectors";
export const CHATGPT_PLUGIN_URL =
  "https://chatgpt.com/plugins/plugin_asdk_app_6b1c461af2b48191ae9d978d0b54587d";
export const GLAMA_CONNECTOR_URL =
  "https://glama.ai/mcp/connectors/io.github.nikhiluttam9999-stack/skilly-store";
export const MCP_REGISTRY_URL =
  "https://registry.modelcontextprotocol.io/v0/servers?search=skilly-store";
