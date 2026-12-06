"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Blocks, LogIn, LogOut, User } from "lucide-react";
import { PublicUser } from "@/lib/types";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<PublicUser | null>(null);

  const loadUser = () => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setUser(d.user || null))
      .catch(() => {});
  };

  useEffect(() => {
    loadUser();
  }, [pathname]);

  useEffect(() => {
    const handler = () => loadUser();
    window.addEventListener("skilly-auth-changed", handler);
    return () => window.removeEventListener("skilly-auth-changed", handler);
  }, []);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    window.dispatchEvent(new Event("skilly-auth-changed"));
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#090b10]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-indigo-600 shadow-md shadow-emerald-950/40">
            <Blocks className="h-5 w-5 text-white" />
          </div>
          <span className="text-lg font-bold tracking-tight text-white">
            Skilly Store
          </span>
        </Link>

        <div className="flex items-center gap-2.5 text-xs">
          <span className="hidden rounded-full bg-emerald-500/15 px-3 py-1 font-semibold text-emerald-300 ring-1 ring-emerald-500/30 sm:inline-block">
            100% Free Launch Access
          </span>

          <Link
            href="/teams"
            className={`hidden rounded-xl border px-3 py-1.5 font-medium transition md:inline-block ${
              pathname.startsWith("/teams")
                ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-300"
                : "border-slate-800 bg-[#111622] text-slate-300 hover:border-slate-700 hover:text-white"
            }`}
          >
            Teams
          </Link>

          <Link
            href="/guides"
            className={`hidden rounded-xl border px-3 py-1.5 font-medium transition md:inline-block ${
              pathname.startsWith("/guides")
                ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-300"
                : "border-slate-800 bg-[#111622] text-slate-300 hover:border-slate-700 hover:text-white"
            }`}
          >
            Guides
          </Link>

          <Link
            href="/creator"
            className={`hidden rounded-xl border px-3 py-1.5 font-medium transition sm:inline-block ${
              pathname === "/creator"
                ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-300"
                : "border-slate-800 bg-[#111622] text-slate-300 hover:border-slate-700 hover:text-white"
            }`}
          >
            Creator Studio
          </Link>

          {user ? (
            <div className="flex items-center gap-2">
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-[#111622] px-3 py-1.5 text-slate-200">
                <User className="h-3.5 w-3.5 text-emerald-400" />
                <span className="max-w-[110px] truncate font-medium">
                  {user.name}
                </span>
                <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] uppercase text-slate-400">
                  {user.role}
                </span>
              </div>

              {user.role === "admin" && pathname !== "/dashboard" && (
                <Link
                  href="/dashboard"
                  className="hidden rounded-xl border border-slate-700 bg-slate-800/70 px-3 py-1.5 font-medium text-slate-200 hover:bg-slate-800 sm:inline-block"
                >
                  Admin
                </Link>
              )}

              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-800 bg-[#111622] px-2.5 py-1.5 text-slate-400 transition hover:border-slate-700 hover:text-white"
                title="Sign out"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-3.5 py-2 font-semibold text-white transition hover:bg-emerald-500 hover:text-slate-950"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Sign In</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
