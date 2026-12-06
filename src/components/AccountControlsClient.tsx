"use client";

import { useEffect, useState } from "react";
import { PublicUser } from "@/lib/types";

export function AccountControlsClient() {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setUser(d.user || null))
      .catch(() => {});
  }, []);

  const handleDelete = async () => {
    setBusy(true);
    setStatus(null);
    try {
      const res = await fetch("/api/auth/me", { method: "DELETE" });
      if (res.ok) {
        setUser(null);
        window.dispatchEvent(new Event("skilly-auth-changed"));
        setStatus("Your account and encrypted personal record have been deleted.");
      } else {
        const d = await res.json().catch(() => ({}));
        setStatus(d.error || "Could not delete account.");
      }
    } catch {
      setStatus("Network error while deleting account.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-4 rounded-xl border border-slate-800 bg-[#0b0f18] p-4 text-xs">
      <p className="font-semibold text-white">Self-Serve Account Deletion (GDPR / DPDP)</p>
      {user ? (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
          <span className="text-slate-300">
            Signed in as <code className="text-emerald-300">{user.email}</code>
          </span>
          <button
            type="button"
            disabled={busy}
            onClick={handleDelete}
            className="rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 font-semibold text-rose-200 hover:bg-rose-500/25 disabled:opacity-60"
          >
            {busy ? "Deleting..." : "Delete My Account & Data"}
          </button>
        </div>
      ) : (
        <p className="mt-1 text-slate-400">
          Sign in first to permanently delete your own account data immediately in one click.
        </p>
      )}
      {status && <p className="mt-2 text-emerald-300">{status}</p>}
    </div>
  );
}
