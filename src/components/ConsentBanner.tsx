"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export function ConsentBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("skilly_consent");
      if (!saved) setVisible(true);
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  const choose = (choice: "essential" | "all") => {
    try {
      window.localStorage.setItem("skilly_consent", choice);
      window.dispatchEvent(new CustomEvent("skilly-consent-changed", { detail: choice }));
    } catch {
      // Ignore
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <aside
      aria-label="Privacy and cookie preferences"
      className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-3xl rounded-2xl border border-slate-700 bg-[#0d121d]/95 p-4 text-xs text-slate-300 shadow-2xl backdrop-blur-md"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="leading-relaxed">
          Skilly Store uses essential auth cookies and privacy-friendly telemetry. You can accept optional sponsor analytics or keep strictly essential cookies.{" "}
          <Link href="/privacy" className="font-medium text-emerald-400 hover:underline">
            Privacy &amp; DPDP Notice
          </Link>
        </p>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => choose("essential")}
            className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 font-medium text-slate-200 hover:bg-slate-700"
          >
            Essential Only
          </button>
          <button
            type="button"
            onClick={() => choose("all")}
            className="rounded-lg bg-emerald-500 px-3 py-1.5 font-semibold text-slate-950 hover:bg-emerald-400"
          >
            Accept All
          </button>
        </div>
      </div>
    </aside>
  );
}
