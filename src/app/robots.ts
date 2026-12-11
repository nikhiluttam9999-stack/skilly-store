import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

const PUBLIC_ALLOW = [
  "/",
  "/items/*",
  "/category/*",
  "/agent/*",
  "/directory",
  "/packs/*",
  "/teams",
  "/mcp",
  "/sponsor",
  "/guides",
  "/guides/*",
  "/company",
  "/creator",
  "/submit",
  "/privacy",
  "/terms",
  "/feed.xml",
  "/llms.txt",
  "/llms-full.txt",
  "/api/mcp",
  "/api/v1/trust/*",
  "/api/badge/*",
  "/.well-known/skills/*",
  "/.well-known/agent-skills/*",
  "/.well-known/oauth-authorization-server",
  "/.well-known/oauth-protected-resource",
  "/.well-known/oauth-protected-resource/*",
];

const PRIVATE_DISALLOW = ["/dashboard", "/api/"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: PUBLIC_ALLOW,
        disallow: PRIVATE_DISALLOW,
      },
      {
        userAgent: [
          "Googlebot",
          "Bingbot",
          "OAI-SearchBot",
          "GPTBot",
          "ChatGPT-User",
          "PerplexityBot",
          "ClaudeBot",
          "Claude-Web",
          "Claude-User",
          "anthropic-ai",
          "Google-Extended",
          "Applebot-Extended",
        ],
        allow: PUBLIC_ALLOW,
        disallow: PRIVATE_DISALLOW,
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
