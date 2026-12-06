export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://skilly-store.vercel.app"
).replace(/\/+$/, "");

export const LUPIX_WEBSITE_URL = "https://nikhiluttam.github.io/LUPIX-AI/";
export const LUPIX_LINKEDIN_URL = "https://www.linkedin.com/company/lupixai";
export const GITHUB_REPO_URL = "https://github.com/nikhiluttam9999-stack/skilly-store";
export const NPM_PACKAGE_URL = "https://www.npmjs.com/package/skilly-store";
export const YOUTUBE_CHANNEL_URL = "https://www.youtube.com/@vidbuddy";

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
    "@type": ["Organization", "EducationalOrganization"],
    name: "LUPIX AI",
    alternateName: ["Skilly Store", "skilly-store"],
    url: SITE_URL,
    logo: `${SITE_URL}/icon`,
    email: "info.lupixai@gmail.com",
    telephone: "+91-7985175413",
    foundingDate: "2026",
    disambiguatingDescription:
      "LUPIX AI operates Skilly Store (skilly-store.vercel.app), an open-source directory and npm CLI for AI coding agent skills, MCP servers, and IDE plugins—unrelated to local home-service apps.",
    address: {
      "@type": "PostalAddress",
      addressLocality: "Kanpur",
      addressRegion: "Uttar Pradesh",
      addressCountry: "IN",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: 26.4499,
      longitude: 80.3319,
    },
    areaServed: [
      { "@type": "City", name: "Kanpur" },
      { "@type": "State", name: "Uttar Pradesh" },
      { "@type": "Country", name: "India" },
      { "@type": "Place", name: "Worldwide" },
    ],
    founder: [
      { "@type": "Person", name: "Er. Nikhil Uttam", jobTitle: "Founder & Lead Instructor" },
      { "@type": "Person", name: "Er. Tarun Srivastava", jobTitle: "Co-Founder & AI Engineer" },
    ],
    sameAs: [
      LUPIX_WEBSITE_URL,
      LUPIX_LINKEDIN_URL,
      GITHUB_REPO_URL,
      NPM_PACKAGE_URL,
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
    alternateName: ["skilly-store", "Skilly Store by LUPIX AI", "skilly-store.vercel.app"],
    url: SITE_URL,
    inLanguage: "en",
    description: `Security-checked marketplace and CLI (npx skilly-store) indexing ${totalCount.toLocaleString()}+ AI coding agent skills (SKILL.md), MCP servers, IDE plugins, and coding rules.`,
    publisher: {
      "@type": "Organization",
      name: "LUPIX AI",
      url: LUPIX_WEBSITE_URL,
    },
    sameAs: [GITHUB_REPO_URL, NPM_PACKAGE_URL, LUPIX_WEBSITE_URL],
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
    alternateName: "skilly-store CLI & Web Directory",
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Windows, macOS, Linux, Web, Android, iOS",
    softwareVersion: "0.1.0",
    url: SITE_URL,
    downloadUrl: NPM_PACKAGE_URL,
    installUrl: NPM_PACKAGE_URL,
    codeRepository: GITHUB_REPO_URL,
    description: `Browse and install ${totalCount.toLocaleString()}+ static-scanned AI agent skills (SKILL.md), MCP servers, and coding artifacts for Antigravity, Claude Code, Cursor, Gemini CLI, Codex, and Windsurf via skilly-store.vercel.app or npx skilly-store.`,
    disambiguatingDescription:
      "Developer software marketplace and npm CLI package (skilly-store) for AI coding agents by LUPIX AI. Not a local services marketplace or skills-store.",
    author: {
      "@type": "Organization",
      name: "LUPIX AI",
      url: LUPIX_WEBSITE_URL,
    },
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
      availability: "https://schema.org/InStock",
    },
  };
}
