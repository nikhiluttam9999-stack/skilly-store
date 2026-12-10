"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Blocks, LogIn, LogOut, Menu, PlusCircle, User, X } from "lucide-react";
import { PublicUser } from "@/lib/types";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<PublicUser | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  const loadUser = () => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setUser(d.user || null))
      .catch(() => {});
  };

  useEffect(() => {
    loadUser();
    const handler = () => loadUser();
    window.addEventListener("skilly-auth-changed", handler);
    return () => window.removeEventListener("skilly-auth-changed", handler);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    window.dispatchEvent(new Event("skilly-auth-changed"));
    router.refresh();
  };

  const navLinkClass = (active: boolean) =>
    `rounded-xl border px-3 py-1.5 font-medium transition ${
      active
        ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-300"
        : "border-slate-800 bg-[#111622] text-slate-300 hover:border-slate-700 hover:text-white"
    }`;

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

        <div className="flex items-center gap-2 text-xs">
          <Link
            href="/teams"
            className={`hidden md:inline-block ${navLinkClass(pathname.startsWith("/teams"))}`}
          >
            Teams
          </Link>

          <Link
            href="/directory"
            className={`hidden md:inline-block ${navLinkClass(pathname.startsWith("/directory"))}`}
          >
            Directory
          </Link>

          <Link
            href="/guides"
            className={`hidden lg:inline-block ${navLinkClass(pathname.startsWith("/guides"))}`}
          >
            Guides
          </Link>

          <Link
            href="/creator"
            className={`hidden sm:inline-block ${navLinkClass(pathname === "/creator")}`}
          >
            Creator Studio
          </Link>

          <Link
            href="/submit"
            className={`hidden items-center gap-1 rounded-xl px-3 py-1.5 font-semibold transition sm:inline-flex ${
              pathname === "/submit"
                ? "bg-emerald-500 text-slate-950"
                : "border border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
            }`}
          >
            <PlusCircle className="h-3.5 w-3.5" />
            <span>Publish</span>
          </Link>

          {user ? (
            <div className="flex items-center gap-2">
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-[#111622] px-3 py-1.5 text-slate-200">
                <User className="h-3.5 w-3.5 text-emerald-400" />
                <span className="max-w-[90px] truncate font-medium">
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

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-800 bg-[#111622] text-slate-300 hover:text-white md:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-slate-800/80 bg-[#0b0e16] px-4 py-3 text-xs md:hidden"
        >
          <div className="grid grid-cols-2 gap-2">
            <Link href="/" className={navLinkClass(pathname === "/")}>
              Store
            </Link>
            <Link href="/directory" className={navLinkClass(pathname.startsWith("/directory"))}>
              Directory
            </Link>
            <Link href="/teams" className={navLinkClass(pathname.startsWith("/teams"))}>
              Skilly Teams
            </Link>
            <Link href="/guides" className={navLinkClass(pathname.startsWith("/guides"))}>
              Guides
            </Link>
            <Link href="/submit" className={navLinkClass(pathname === "/submit")}>
              + Publish Skill
            </Link>
            <Link href="/creator" className={navLinkClass(pathname === "/creator")}>
              Creator Studio
            </Link>
            <Link href="/sponsor" className={navLinkClass(pathname === "/sponsor")}>
              Sponsor
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
