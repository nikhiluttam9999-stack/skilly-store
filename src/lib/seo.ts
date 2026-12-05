export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://skilly-store.vercel.app"
).replace(/\/+$/, "");

export const LUPIX_WEBSITE_URL = "https://nikhiluttam.github.io/LUPIX-AI/";
export const LUPIX_LINKEDIN_URL = "https://www.linkedin.com/company/lupixai";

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
    alternateName: "Skilly Store",
    url: SITE_URL,
    logo: `${LUPIX_WEBSITE_URL}logo-lupixai.png`,
    email: "info.lupixai@gmail.com",
    telephone: "+91-7985175413",
    foundingDate: "2026",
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
    sameAs: [LUPIX_WEBSITE_URL, LUPIX_LINKEDIN_URL, `${SITE_URL}/company`],
  };
}

export function buildWebSiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Skilly Store",
    alternateName: "Skilly Store by LUPIX AI",
    url: SITE_URL,
    inLanguage: "en",
    publisher: {
      "@type": "Organization",
      name: "LUPIX AI",
      url: LUPIX_WEBSITE_URL,
    },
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
