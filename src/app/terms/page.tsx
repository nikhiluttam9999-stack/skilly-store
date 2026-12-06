import type { Metadata } from "next";
import Link from "next/link";
import { TakedownFormClient } from "@/components/TakedownFormClient";

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://skilly-store.vercel.app"
).replace(/\/+$/, "");

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "Terms of Service for Skilly Store by LUPIX AI, covering free and claimed open-source listings, Trust Grade disclaimers, and Creator Studio 70/30 revenue-share and $10 minimum payout terms.",
  alternates: {
    canonical: `${SITE_URL}/terms`,
  },
  openGraph: {
    title: "Terms of Service",
    description:
      "Terms governing open-source listings, Trust Grade safety disclaimers, and Creator Studio 70/30 revenue sharing on Skilly Store.",
    type: "website",
    url: `${SITE_URL}/terms`,
    siteName: "Skilly Store",
  },
  twitter: {
    card: "summary",
    title: "Terms of Service",
    description:
      "Terms governing open-source listings, Trust Grade safety disclaimers, and Creator Studio 70/30 revenue sharing on Skilly Store.",
  },
};

export default function TermsOfServicePage() {
  return (
    <div className="mx-auto max-w-4xl space-y-8 pb-10">
      <nav className="flex items-center gap-2 text-xs text-slate-400">
        <Link href="/" className="transition-colors hover:text-emerald-400">
          Skilly Store
        </Link>
        <span>/</span>
        <span className="text-slate-200">Terms of Service</span>
      </nav>

      <header className="rounded-2xl border border-slate-800 bg-gradient-to-br from-[#0f1624] via-[#0c111b] to-[#090b10] p-6 sm:p-8">
        <span className="inline-flex rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400">
          Platform Terms
        </span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-white">
          Terms of Service
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Effective Date: December 5, 2026 · Operated by{" "}
          <Link href="/company" className="text-emerald-400 hover:underline">
            LUPIX AI
          </Link>{" "}
          · Questions:{" "}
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
            1. Acceptance of Terms
          </h2>
          <p className="mt-2 text-slate-300">
            By accessing or using Skilly Store (operated by{" "}
            <strong>LUPIX AI</strong>), you agree to these Terms of Service and
            our{" "}
            <Link href="/privacy" className="text-emerald-400 hover:underline">
              Privacy Policy
            </Link>
            . If you do not agree, please discontinue use of the platform.
          </p>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-[#111622] p-6">
          <h2 className="text-lg font-semibold text-white">
            2. Free &amp; Claimed Open-Source Listings
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-slate-300">
            <li>
              <strong>Catalog &amp; Upstream Licenses:</strong> Skilly Store
              indexes public AI agent skills (
              <code className="rounded bg-slate-900 px-1.5 py-0.5 text-xs text-slate-200">
                SKILL.md
              </code>
              ), MCP servers, plugins, and coding artifacts—including via
              automated GitHub synchronization and creator submissions at{" "}
              <Link href="/submit" className="text-emerald-400 hover:underline">
                /submit
              </Link>
              . Every extension remains governed by the upstream license stated
              in its repository (such as MIT, Apache-2.0, or creator-specified
              terms).
            </li>
            <li>
              <strong>Claiming Listings:</strong> Maintainers may claim an
              indexed extension in{" "}
              <Link href="/creator" className="text-emerald-400 hover:underline">
                Creator Studio
              </Link>{" "}
              by adding{" "}
              <code className="rounded bg-slate-900 px-1.5 py-0.5 text-xs text-emerald-300">
                skilly-verify:&lt;handle&gt;
              </code>{" "}
              to their repository README for instant verification or requesting
              Admin review. By claiming or submitting a listing, you represent
              that you are the rightful author or authorized maintainer and have
              authority to publish it.
            </li>
            <li>
              <strong>Takedowns &amp; Opt-Out:</strong> Copyright holders or repository owners
              seeking removal or correction of a listing may email{" "}
              <a
                href="mailto:info.lupixai@gmail.com"
                className="text-emerald-400 hover:underline"
              >
                info.lupixai@gmail.com
              </a>{" "}
              or submit an immediate opt-out below (blocked repositories stay permanently excluded from sync).
            </li>
          </ul>
          <TakedownFormClient />
        </section>

        <section className="rounded-2xl border border-slate-800 bg-[#111622] p-6">
          <h2 className="text-lg font-semibold text-white">
            3. Trust Grade &amp; Security Informational Disclaimers
          </h2>
          <p className="mt-2 text-slate-300">
            Trust Scores, Trust Grades (
            <code className="rounded bg-slate-900 px-1.5 py-0.5 text-xs text-emerald-300">
              A+
            </code>
            ,{" "}
            <code className="rounded bg-slate-900 px-1.5 py-0.5 text-xs text-emerald-300">
              A
            </code>
            ,{" "}
            <code className="rounded bg-slate-900 px-1.5 py-0.5 text-xs text-amber-300">
              B
            </code>
            ,{" "}
            <code className="rounded bg-slate-900 px-1.5 py-0.5 text-xs text-rose-300">
              C
            </code>
            ), static security flags, and Mobile / Laptop compatibility labels
            are generated from automated heuristics for{" "}
            <strong>informational purposes only</strong>.
          </p>
          <p className="mt-2 text-slate-300">
            A high Trust Grade does not constitute an audit, endorsement, or
            warranty of safety, security, or suitability. You are solely
            responsible for inspecting source repositories, install commands,
            environment variables, and permissions before running any skill,
            MCP server, plugin, or script on your devices.
          </p>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-[#111622] p-6">
          <h2 className="text-lg font-semibold text-white">
            4. Creator Studio 70/30 Revenue Share &amp; $10 Minimum Payout
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-slate-300">
            <li>
              <strong>70/30 Revenue Split:</strong> Verified creators earn{" "}
              <strong>70%</strong> of attributed sponsor and ad pool revenue
              calculated from qualified, deduplicated sponsored installs (capped
              at 1 qualified install per user session every 24 hours). The
              remaining <strong>30%</strong> supports platform hosting,
              bandwidth, verification, and payment operations by LUPIX AI.
            </li>
            <li>
              <strong>$10 Minimum Payout Threshold:</strong> Creators must
              configure a valid payout destination (<strong>UPI</strong> or{" "}
              <strong>PayPal</strong>) in Creator Studio and accrue at least{" "}
              <strong>$10.00 USD</strong> in available verified earnings before
              submitting a payout request.
            </li>
            <li>
              <strong>Verification &amp; Anti-Abuse:</strong> Ledger balances
              and payout requests are subject to deduplication, sponsor pool
              accounting, and anti-fraud review. Artificial traffic, scripted
              installs, or fraudulent claims forfeit accrued balances and may
              result in account suspension.
            </li>
          </ul>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-[#111622] p-6">
          <h2 className="text-lg font-semibold text-white">
            5. Acceptable Use
          </h2>
          <p className="mt-2 text-slate-300">
            You agree not to upload or promote malware, obfuscated credential
            stealers, spam listings, impersonated repositories, or automated
            bots targeting AdSense ads, Direct Sponsors, or install counters.
            LUPIX AI reserves the right to remove listings, revoke verification
            badges, or suspend accounts that violate these rules.
          </p>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-[#111622] p-6">
          <h2 className="text-lg font-semibold text-white">
            6. Disclaimer of Warranties &amp; Limitation of Liability
          </h2>
          <p className="mt-2 text-slate-300">
            Skilly Store is provided &ldquo;as is&rdquo; and &ldquo;as
            available&rdquo; without warranties of any kind, express or implied.
            To the fullest extent permitted by law, LUPIX AI shall not be
            liable for any indirect, incidental, special, or consequential
            damages arising from third-party extensions, upstream code changes,
            or service interruptions.
          </p>
        </section>
      </div>
    </div>
  );
}
