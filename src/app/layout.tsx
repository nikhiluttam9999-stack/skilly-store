import type { Metadata } from "next";
import Link from "next/link";
import Script from "next/script";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import { Navbar } from "@/components/Navbar";
import { TrafficTracker } from "@/components/TrafficTracker";

export const metadata: Metadata = {
  title: "Skilly Store — AI Skills, Plugins, MCPs & Artifacts",
  description:
    "Browse and install verified AI agent skills, plugins, MCP servers, and workflow artifacts directly in Skilly Store.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const adsenseClientId = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID;

  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col bg-[#090b10] text-slate-100 antialiased selection:bg-emerald-500/30 selection:text-emerald-200">
        {adsenseClientId ? (
          <Script
            async
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsenseClientId}`}
            crossOrigin="anonymous"
            strategy="afterInteractive"
          />
        ) : null}

        <Navbar />
        <TrafficTracker />
        <Analytics />

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-6 sm:px-6 lg:px-8">
          {children}
        </main>

        <footer className="border-t border-slate-800/80 bg-[#07090d] py-6 text-xs text-slate-500">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 sm:flex-row sm:px-6 lg:px-8">
            <span>© {new Date().getFullYear()} Skilly Store. Verified AI Extensions.</span>
            <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
              <Link href="/" className="hover:text-slate-300">
                Store
              </Link>
              <Link href="/creator" className="hover:text-slate-300">
                Creator Studio (70% Share)
              </Link>
              <Link href="/submit" className="hover:text-slate-300">
                Become a Creator
              </Link>
              <Link href="/company" className="hover:text-slate-300">
                LUPIX AI
              </Link>
              <Link href="/privacy" className="hover:text-slate-300">
                Privacy
              </Link>
              <Link href="/terms" className="hover:text-slate-300">
                Terms
              </Link>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
