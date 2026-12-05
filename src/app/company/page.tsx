import type { Metadata } from "next";
import Link from "next/link";
import { getCatalogStats } from "@/lib/db";
import { buildOrganizationJsonLd, serializeJsonLd, SITE_URL } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const stats = getCatalogStats();
  const totalLabel = `${stats.total.toLocaleString()}+`;
  return {
    title: "LUPIX AI — Company Profile (Kanpur, India)",
    description:
      "LUPIX AI builds practical AI developer tools including Skilly Store and delivers hands-on industry training in AI, Machine Learning, Generative AI, Cyber Security, and Software Engineering in Kanpur, India and globally.",
    keywords: [
      "LUPIX AI",
      "LUPIX AI Kanpur",
      "AI training Kanpur",
      "Generative AI course India",
      "Cyber Security training Kanpur",
      "Skilly Store",
    ],
    alternates: {
      canonical: `${SITE_URL}/company`,
    },
    openGraph: {
      title: "LUPIX AI — AI Engineering, Training & Skilly Store",
      description: `Meet LUPIX AI (Kanpur, India), the team behind Skilly Store (${totalLabel} verified AI agent skills, MCPs, plugins, and artifacts) and practical AI & cybersecurity education.`,
      type: "website",
      url: `${SITE_URL}/company`,
    },
    other: {
      "geo.region": "IN-UP",
      "geo.placename": "Kanpur, Uttar Pradesh, India",
      "geo.position": "26.4499;80.3319",
      ICBM: "26.4499, 80.3319",
    },
  };
}

const leadership = [
  {
    initials: "NU",
    name: "Er. Nikhil Uttam",
    role: "Founder & Lead Instructor",
    bio: "Leads AI engineering, Skilly Store architecture, and practical industry training programs across Generative AI, ML, and agent systems.",
  },
  {
    initials: "TS",
    name: "Er. Tarun Srivastava",
    role: "Co-Founder & AI Engineer",
    bio: "Drives applied machine learning systems, engineering mentorship, and hands-on technical curriculum delivery.",
  },
  {
    initials: "AA",
    name: "Mr. Atul Anand",
    role: "Technical Mentor & Security Specialist",
    bio: "Mentors learners in cybersecurity, ethical hacking, software foundations, and real-world project execution.",
  },
];

export default function CompanyProfilePage() {
  const stats = getCatalogStats();
  const totalLabel = `${stats.total.toLocaleString()}+`;
  const lastSyncDate = stats.lastSyncedAt
    ? new Date(stats.lastSyncedAt).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : null;

  const expertiseAreas = [
    {
      title: "AI Agents & Developer Tooling",
      detail: `Creators of Skilly Store—indexing ${totalLabel} verified Skills, MCP servers, plugins, and artifacts with static security Trust Grades and 6-hour GitHub synchronization.`,
    },
    {
      title: "Generative AI & LLM Engineering",
      detail:
        "Hands-on programs covering prompt engineering, RAG architectures, agentic workflows, evaluation pipelines, and real-world API integrations.",
    },
    {
      title: "Machine Learning & Deep Learning",
      detail:
        "Applied Python, scikit-learn, neural networks, computer vision, NLP, and end-to-end model deployment projects.",
    },
    {
      title: "Cyber Security & Ethical Hacking",
      detail:
        "Practical defensive and offensive security training covering vulnerability assessment, secure coding, and static code guardrails.",
    },
    {
      title: "Python & Full-Stack Engineering",
      detail:
        "Production software engineering fundamentals, backend APIs, modern web apps, and cloud deployment workflows.",
    },
    {
      title: "Industry Projects & Mentorship",
      detail:
        "Structured internships, workshops, campus readiness, and direct technical mentorship bridging classrooms and engineering teams.",
    },
  ];

  const companyFacts = [
    { label: "Organization", value: "LUPIX AI" },
    { label: "Founded", value: "2026" },
    { label: "Headquarters", value: "Kanpur, Uttar Pradesh, India" },
    { label: "Industry", value: "IT Services, AI Engineering & EdTech" },
    {
      label: "Flagship Platform",
      value: `Skilly Store (${totalLabel} Extensions)`,
    },
    { label: "Contact Email", value: "info.lupixai@gmail.com" },
  ];

  const metricCards = [
    { count: `${stats.skills.toLocaleString()}+`, label: "Agent Skills" },
    { count: `${stats.mcps.toLocaleString()}+`, label: "MCP Servers" },
    { count: `${stats.plugins.toLocaleString()}+`, label: "Plugins" },
    { count: `${stats.artifacts.toLocaleString()}+`, label: "Coding Artifacts" },
  ];

  const companyJsonLd = [
    buildOrganizationJsonLd(),
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Skilly Store", item: `${SITE_URL}/` },
        {
          "@type": "ListItem",
          position: 2,
          name: "LUPIX AI Company Profile",
          item: `${SITE_URL}/company`,
        },
      ],
    },
  ];

  return (
    <div className="space-y-10 pb-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(companyJsonLd) }}
      />
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-slate-400">
        <Link href="/" className="hover:text-emerald-400 transition-colors">
          Skilly Store
        </Link>
        <span>/</span>
        <span className="text-slate-200">LUPIX AI Company Profile</span>
      </nav>

      {/* Hero Section */}
      <section className="rounded-2xl border border-slate-800 bg-gradient-to-br from-[#0f1624] via-[#0c111b] to-[#090b10] p-6 sm:p-10">
        <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium text-emerald-400">
          <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1">
            Official Company Profile
          </span>
          <span className="rounded-full border border-slate-700 bg-slate-800/70 px-3 py-1 text-slate-300">
            Kanpur, India · Est. 2026
          </span>
        </div>

        <h1 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
          LUPIX AI
        </h1>
        <p className="mt-3 max-w-3xl text-base leading-relaxed text-slate-300 sm:text-lg">
          Building practical AI developer infrastructure and transforming students
          into industry-ready AI &amp; software engineering professionals through
          real-world projects, mentorship, and open tooling.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
          >
            Explore Skilly Store
          </Link>
          <a
            href="https://nikhiluttam.github.io/LUPIX-AI/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-medium text-slate-100 transition hover:border-emerald-500/50 hover:text-emerald-300"
          >
            Official Website ↗
          </a>
          <a
            href="https://www.linkedin.com/company/lupixai"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-medium text-slate-100 transition hover:border-sky-500/50 hover:text-sky-300"
          >
            LinkedIn Page ↗
          </a>
        </div>
      </section>

      {/* Company Overview & Key Facts */}
      <section className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-800 bg-[#0d111a] p-6 lg:col-span-2">
          <h2 className="text-lg font-semibold text-white">About LUPIX AI</h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            LUPIX AI is a technology-driven engineering and learning company focused
            on Artificial Intelligence, Machine Learning, Generative AI, Cyber Security,
            and Software Development. Our mission is to bridge the gap between academic
            foundations and real-world engineering teams through hands-on training,
            production workshops, internships, and developer-first open platforms.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            As our flagship developer platform,{" "}
            <Link href="/" className="font-medium text-emerald-400 hover:underline">
              Skilly Store
            </Link>{" "}
            unifies {totalLabel} verified AI coding agent skills, MCP servers,
            plugins, and workflow artifacts across {stats.categories} categories—complete
            with static security Trust Grades (A+ to C), agent compatibility filters,
            and 6-hour automated GitHub catalog updates.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#0d111a] p-6">
          <h2 className="text-lg font-semibold text-white">Company Facts</h2>
          <dl className="mt-4 space-y-3 text-sm">
            {companyFacts.map((fact) => (
              <div
                key={fact.label}
                className="flex items-start justify-between gap-4 border-b border-slate-800/70 pb-2 last:border-b-0 last:pb-0"
              >
                <dt className="text-slate-400">{fact.label}</dt>
                <dd className="text-right font-medium text-slate-100">{fact.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Flagship Product Metrics */}
      <section className="rounded-2xl border border-emerald-500/20 bg-[#0c1318] p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold text-white">
                Flagship Product: Skilly Store
              </h2>
              {lastSyncDate && (
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                  Live Catalog · Synced {lastSyncDate}
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-slate-400">
              Free, verified extension directory for Antigravity, Claude Code, Cursor,
              Gemini CLI, Codex, and Windsurf.
            </p>
          </div>
          <Link
            href="/submit"
            className="inline-flex shrink-0 items-center justify-center rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20"
          >
            Submit an Extension →
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {metricCards.map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-slate-800 bg-[#090d14] p-4 text-center"
            >
              <div className="text-2xl font-bold text-emerald-400">{stat.count}</div>
              <div className="mt-1 text-xs text-slate-400">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Core Expertise */}
      <section>
        <h2 className="text-lg font-semibold text-white">Areas of Expertise</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {expertiseAreas.map((area) => (
            <div
              key={area.title}
              className="rounded-xl border border-slate-800 bg-[#0d111a] p-5"
            >
              <h3 className="text-sm font-semibold text-emerald-300">{area.title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                {area.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Leadership Team */}
      <section>
        <h2 className="text-lg font-semibold text-white">Leadership &amp; Mentors</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {leadership.map((member) => (
            <div
              key={member.name}
              className="rounded-xl border border-slate-800 bg-[#0d111a] p-5"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-500/10 text-sm font-bold text-emerald-300">
                  {member.initials}
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white">{member.name}</h3>
                  <p className="text-xs text-emerald-400">{member.role}</p>
                </div>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-400">
                {member.bio}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Connect / Contact */}
      <section className="rounded-2xl border border-slate-800 bg-[#0d111a] p-6">
        <h2 className="text-lg font-semibold text-white">Connect with LUPIX AI</h2>
        <p className="mt-2 text-sm text-slate-400">
          Reach out for AI workshops, corporate training, internships, or Skilly Store
          partnerships.
        </p>
        <div className="mt-4 flex flex-wrap gap-3 text-sm">
          <a
            href="mailto:info.lupixai@gmail.com"
            className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-slate-200 transition hover:border-emerald-500/50 hover:text-emerald-300"
          >
            info.lupixai@gmail.com
          </a>
          <a
            href="tel:+917985175413"
            className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-slate-200 transition hover:border-emerald-500/50 hover:text-emerald-300"
          >
            +91 79851 75413
          </a>
          <a
            href="https://chat.whatsapp.com/D5wb6QjVYBh7tTgG6b65hW"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-emerald-300 transition hover:bg-emerald-500/20"
          >
            Join WhatsApp Community ↗
          </a>
          <a
            href="https://wa.me/917985175413"
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-slate-200 transition hover:border-emerald-500/50 hover:text-emerald-300"
          >
            WhatsApp Direct ↗
          </a>
        </div>
      </section>
    </div>
  );
}
