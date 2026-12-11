import type { Metadata } from "next";
import Link from "next/link";
import { AccountControlsClient } from "@/components/AccountControlsClient";

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://skilly-store.vercel.app"
).replace(/\/+$/, "");

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How Skilly Store and LUPIX AI handle 6-digit email OTP sign-in, session and credential vault cookies, Upstash Redis storage, Vercel Web Analytics, Google AdSense, and Direct Sponsors.",
  alternates: {
    canonical: `${SITE_URL}/privacy`,
  },
  openGraph: {
    title: "Privacy Policy",
    description:
      "Privacy practices for Skilly Store by LUPIX AI, including authentication cookies, analytics, storage, and advertising disclosures.",
    type: "website",
    url: `${SITE_URL}/privacy`,
    siteName: "Skilly Store",
  },
  twitter: {
    card: "summary",
    title: "Privacy Policy",
    description:
      "Privacy practices for Skilly Store by LUPIX AI, including authentication cookies, analytics, storage, and advertising disclosures.",
  },
};

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-8 pb-10">
      <nav className="flex items-center gap-2 text-xs text-slate-400">
        <Link href="/" className="transition-colors hover:text-emerald-400">
          Skilly Store
        </Link>
        <span>/</span>
        <span className="text-slate-200">Privacy Policy</span>
      </nav>

      <header className="rounded-2xl border border-slate-800 bg-gradient-to-br from-[#0f1624] via-[#0c111b] to-[#090b10] p-6 sm:p-8">
        <span className="inline-flex rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400">
          Legal &amp; Compliance
        </span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-white">
          Privacy Policy
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Effective Date: December 5, 2026 · Operated by{" "}
          <Link href="/company" className="text-emerald-400 hover:underline">
            LUPIX AI
          </Link>{" "}
          (Kanpur, India) · Contact:{" "}
          <a
            href="mailto:info.lupixai@gmail.com"
            className="text-emerald-400 hover:underline"
          >
            info.lupixai@gmail.com
          </a>
        </p>
      </header>

      <div className="space-y-6 text-sm leading-relaxed text-slate-300">
        <section className="rounded-2xl border border-slate-800 bg-[#111622] p-6">
          <h2 className="text-lg font-semibold text-white">
            1. Overview &amp; Data Controller
          </h2>
          <p className="mt-2 text-slate-300">
            Skilly Store ({" "}
            <code className="rounded bg-slate-900 px-1.5 py-0.5 text-xs text-emerald-300">
              {SITE_URL}
            </code>
            ) is operated by <strong>LUPIX AI</strong>. This Privacy Policy
            explains what information we process when you browse AI skills,
            MCP servers, plugins, and coding artifacts, sign in to install or
            publish extensions, or participate in Creator Studio.
          </p>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-[#111622] p-6">
          <h2 className="text-lg font-semibold text-white">
            2. Account Sign-In &amp; 6-Digit Email OTP Verification
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-slate-300">
            <li>
              <strong>Account Details:</strong> When you create an account or
              sign in, we collect your email address, display name, public
              creator handle, and—if you choose password sign-in—a salted{" "}
              <code className="rounded bg-slate-900 px-1.5 py-0.5 text-xs text-slate-200">
                scrypt
              </code>{" "}
              password hash. We never store plaintext passwords.
            </li>
            <li>
              <strong>6-Digit Email OTP:</strong> To verify email ownership
              during signup, passwordless login, or password reset, we send a
              time-limited 6-digit one-time passcode to your email address via
              our configured email delivery provider and validate a signed
              HMAC challenge token.
            </li>
            <li>
              <strong>Creator Payout Profiles:</strong> If you use{" "}
              <Link href="/creator" className="text-emerald-400 hover:underline">
                Creator Studio
              </Link>
              , you may provide a payout method (UPI ID or PayPal email) and
              GitHub handle for repository ownership verification and revenue
              payouts.
            </li>
          </ul>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-[#111622] p-6">
          <h2 className="text-lg font-semibold text-white">
            3. Cookies &amp; Browser Storage
          </h2>
          <p className="mt-2 text-slate-300">
            Skilly Store uses essential HTTP-only cookies and limited browser
            storage to keep your session secure across serverless requests:
          </p>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-slate-300">
            <li>
              <code className="rounded bg-slate-900 px-1.5 py-0.5 text-xs text-emerald-300">
                skilly_session
              </code>{" "}
              (HTTP-only cookie, 7-day TTL): An HMAC-SHA256 signed token
              identifying your active signed-in session.
            </li>
            <li>
              <code className="rounded bg-slate-900 px-1.5 py-0.5 text-xs text-emerald-300">
                skilly_cred_vault
              </code>{" "}
              (HTTP-only encrypted cookie, 180-day TTL): An AES-256-GCM
              encrypted credential vault storing up to three recent account
              records in your browser so your credentials remain accessible
              across stateless serverless deployments.
            </li>
            <li>
              <code className="rounded bg-slate-900 px-1.5 py-0.5 text-xs text-emerald-300">
                skilly_sid
              </code>{" "}
              (localStorage): A pseudonymous browser session ID used to
              aggregate page views, searches, and install deduplication without
              requiring third-party tracking profiles.
            </li>
          </ul>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-[#111622] p-6">
          <h2 className="text-lg font-semibold text-white">
            4. Data Storage (Upstash Redis &amp; Catalog Store)
          </h2>
          <p className="mt-2 text-slate-300">
            Account records, Creator Studio ownership claims, revenue ledger
            entries, payout requests, ad slot metrics, and user-submitted
            listings are persisted in <strong>Upstash Redis</strong> (or Vercel
            KV) when configured, alongside bundled catalog metadata. Public
            catalog listings also reference publicly available GitHub repository
            URLs, star counts, and documentation files (such as{" "}
            <code className="rounded bg-slate-900 px-1.5 py-0.5 text-xs text-slate-200">
              README.md
            </code>{" "}
            or{" "}
            <code className="rounded bg-slate-900 px-1.5 py-0.5 text-xs text-slate-200">
              SKILL.md
            </code>
            ).
          </p>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-[#111622] p-6">
          <h2 className="text-lg font-semibold text-white">
            5. Analytics (Vercel Web Analytics &amp; First-Party Metrics)
          </h2>
          <p className="mt-2 text-slate-300">
            We use <strong>Vercel Web Analytics</strong> to measure aggregate
            traffic and site performance, along with first-party event logging (
            <code className="rounded bg-slate-900 px-1.5 py-0.5 text-xs text-slate-200">
              /api/analytics/track
            </code>
            ) that records visited paths, extension slugs, search queries,
            referrers, device type (desktop, tablet, mobile), and browser
            family. This data helps improve search quality, verify qualified
            installs, and compute creator revenue attribution.
          </p>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-[#111622] p-6">
          <h2 className="text-lg font-semibold text-white">
            6. Google AdSense &amp; Direct Sponsors
          </h2>
          <p className="mt-2 text-slate-300">
            To keep Skilly Store free for developers and fund the 70% Creator
            Revenue Share program, we display Direct Sponsor placements
            (including our 5-second Direct Sponsor Security Check before free
            installs) and, when enabled, <strong>Google AdSense</strong> ads.
          </p>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-slate-300">
            <li>
              Third-party vendors, including Google, may use cookies or similar
              technologies to serve ads based on a user&apos;s prior visits to
              this website or other websites.
            </li>
            <li>
              Google&apos;s use of advertising cookies enables it and its
              partners to serve relevant ads. You may opt out of personalized
              advertising by visiting{" "}
              <a
                href="https://adssettings.google.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-emerald-400 hover:underline"
              >
                Google Ads Settings
              </a>{" "}
              or{" "}
              <a
                href="https://www.aboutads.info/choices/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-emerald-400 hover:underline"
              >
                aboutads.info
              </a>
              .
            </li>
            <li>
              Direct Sponsor cards record aggregate impression and click counts
              for sponsor reporting and creator pool accounting.
            </li>
          </ul>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-[#111622] p-6">
          <h2 className="text-lg font-semibold text-white">
            7. Your Choices, DPDP Grievance Officer &amp; Self-Serve Deletion
          </h2>
          <p className="mt-2 text-slate-300">
            You can sign out at any time to clear{" "}
            <code className="rounded bg-slate-900 px-1.5 py-0.5 text-xs text-slate-200">
              skilly_session
            </code>{" "}
            or clear browser cookies and localStorage to remove{" "}
            <code className="rounded bg-slate-900 px-1.5 py-0.5 text-xs text-slate-200">
              skilly_cred_vault
            </code>{" "}
            and{" "}
            <code className="rounded bg-slate-900 px-1.5 py-0.5 text-xs text-slate-200">
              skilly_sid
            </code>
            . Cross-border infrastructure operates on Vercel &amp; Upstash Redis (US/EU/global edge). Under India&apos;s DPDP Act 2023 and EU GDPR, our Grievance Officer (Er. Nikhil Uttam, Kanpur, India) responds within 72 hours at{" "}
            <a
              href="mailto:info.lupixai@gmail.com"
              className="text-emerald-400 hover:underline"
            >
              info.lupixai@gmail.com
            </a>
            .
          </p>
          <AccountControlsClient />
        </section>

        <section className="rounded-2xl border border-slate-800 bg-[#111622] p-6">
          <h2 className="text-lg font-semibold text-white">
            8. Data Retention &amp; Deletion Schedule
          </h2>
          <p className="mt-2 text-slate-300">
            We determine data retention periods based on the minimum duration required to operate authentication, enforce security rate limits, and meet legal or accounting obligations:
          </p>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-slate-300">
            <li>
              <strong>Remote MCP Queries (`/api/mcp`):</strong> Search queries, manifest texts submitted to <code>audit_skill_content</code>, and public GitHub lookups are processed statelessly in memory and are <strong>not retained</strong> after returning the response.
            </li>
            <li>
              <strong>OAuth 2.1 PKCE Codes &amp; Tokens:</strong> Authorization codes expire within 10 minutes; MCP access tokens expire after 1 hour; refresh tokens expire after 30 days.
            </li>
            <li>
              <strong>Account &amp; Session Records:</strong> One-time 6-digit email verification codes expire after 10 minutes; active <code>skilly_session</code> cookies expire after 30 days. Registered account records (email, handle, reviews, and creator payouts) are retained while your account remains active and are permanently deleted immediately upon self-serve account deletion above or within 72 hours of a deletion request to <code>info.lupixai@gmail.com</code>.
            </li>
            <li>
              <strong>Telemetry &amp; Security Logs:</strong> Anonymous aggregate page-view and install counts are retained for 12 months for creator attribution and abuse prevention, after which session identifiers are purged.
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
}
