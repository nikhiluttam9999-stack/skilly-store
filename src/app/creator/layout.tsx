import type { Metadata } from "next";
import { serializeJsonLd, SITE_URL } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Creator Studio — Earn 70% Revenue Share on AI Skills & MCPs",
  description:
    "Publish or claim your AI agent skills, MCP servers, plugins, and coding rules on Skilly Store. Verify via GitHub and earn 70% revenue share paid via UPI or PayPal.",
  keywords: [
    "Creator Studio Skilly Store",
    "monetize MCP server",
    "monetize AI skills",
    "70% creator revenue share",
    "skilly-verify",
    "UPI PayPal developer payouts",
  ],
  alternates: { canonical: `${SITE_URL}/creator` },
  openGraph: {
    title: "Skilly Store Creator Studio — 70% Revenue Share",
    description:
      "Claim your indexed GitHub repository and earn 70% revenue share on qualified installs via UPI or PayPal.",
    type: "website",
    url: `${SITE_URL}/creator`,
  },
};

export default function CreatorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "How much do creators earn on Skilly Store?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Verified creators earn 70% of attributed Sponsor & Ad Pool value on deduplicated qualified installs, with payouts via UPI (India) or PayPal (Global) starting at $10.00 USD.",
        },
      },
      {
        "@type": "Question",
        name: "How do I verify ownership of an existing GitHub repo?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "Add skilly-verify:<your-handle> to your repository README or description for instant verification in Creator Studio, or submit a claim for admin approval.",
        },
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqJsonLd) }}
      />
      {children}
    </>
  );
}
