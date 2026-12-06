export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://skilly-store.vercel.app"
).replace(/\/+$/, "");

export const LUPIX_WEBSITE_URL = "https://nikhiluttam.github.io/LUPIX-AI/";
export const LUPIX_LINKEDIN_URL = "https://www.linkedin.com/company/lupixai";
export const GITHUB_REPO_URL = "https://github.com/nikhiluttam9999-stack/skilly-store";
export const NPM_PACKAGE_URL = "https://www.npmjs.com/package/skilly-store";
export const YOUTUBE_CHANNEL_URL = "https://www.youtube.com/@vidbuddy";

export function slugifySegment(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Safely serializes JSON-LD so embedded `<` characters can never break out of
 * a `<script type="application/ld+json">` tag.
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function buildOrganizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Skilly Store",
    alternateName: ["skilly-store", "Skilly Store Registry"],
    url: SITE_URL,
    logo: `${SITE_URL}/icon`,
    foundingDate: "2026",
    description:
      "Cross-agent security scanner, discovery registry, and CLI (npx skilly-store) for AI coding agent skills (SKILL.md), MCP servers, plugins, and team allowlists.",
    parentOrganization: {
      "@type": "Organization",
      name: "LUPIX AI",
      url: LUPIX_WEBSITE_URL,
    },
    sameAs: [
      GITHUB_REPO_URL,
      NPM_PACKAGE_URL,
      LUPIX_WEBSITE_URL,
      LUPIX_LINKEDIN_URL,
      YOUTUBE_CHANNEL_URL,
      `${SITE_URL}/company`,
    ],
  };
}

export function buildWebSiteJsonLd(totalCount = 2524) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Skilly Store",
    alternateName: ["skilly-store", "skilly-store.vercel.app"],
    url: SITE_URL,
    inLanguage: "en",
    description: `Agent-agnostic security registry and CLI (npx skilly-store) indexing ${totalCount.toLocaleString()}+ AI coding agent skills (SKILL.md), MCP servers, IDE plugins, and team policies.`,
    publisher: {
      "@type": "Organization",
      name: "Skilly Store",
      url: SITE_URL,
    },
    sameAs: [GITHUB_REPO_URL, NPM_PACKAGE_URL],
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${SITE_URL}/?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export function buildSoftwareCatalogJsonLd(totalCount = 2524) {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "Skilly Store",
    alternateName: "skilly-store CLI & Agent Registry",
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Windows, macOS, Linux, Web, Android, iOS",
    softwareVersion: "0.1.2",
    url: SITE_URL,
    downloadUrl: NPM_PACKAGE_URL,
    installUrl: NPM_PACKAGE_URL,
    codeRepository: GITHUB_REPO_URL,
    description: `Browse, security-scan, and install ${totalCount.toLocaleString()}+ AI coding agent skills (SKILL.md), MCP servers, and coding rules across Antigravity, Claude Code, Cursor, Gemini CLI, Codex, and Windsurf via npx skilly-store.`,
    author: {
      "@type": "Organization",
      name: "Skilly Store",
      url: SITE_URL,
    },
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
      availability: "https://schema.org/InStock",
    },
  };
}
