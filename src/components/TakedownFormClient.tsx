"use client";

import { useState } from "react";

export function TakedownFormClient({ defaultSlug = "" }: { defaultSlug?: string }) {
  const [slug, setSlug] = useState(defaultSlug);
  const [githubUrl, setGithubUrl] = useState("");
  const [email, setEmail] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    setError(null);
    try {
      const res = await fetch("/api/takedown", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, githubUrl, email, reason }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(d.error || "Could not submit takedown request.");
      } else {
        setMessage(d.message || "Takedown request processed.");
        setReason("");
      }
    } catch {
      setError("Network error submitting takedown request.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      id="takedown"
      onSubmit={handleSubmit}
      className="mt-4 space-y-3 rounded-xl border border-slate-800 bg-[#0b0f18] p-4 text-xs"
    >
      <p className="font-semibold text-white">
        Self-Serve Maintainer Opt-Out / DMCA Removal Request
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <input
          type="text"
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          placeholder="Listing slug (e.g. owner-repo)"
          className="rounded-lg border border-slate-700 bg-[#090c14] px-3 py-2 text-white focus:border-emerald-500 focus:outline-none"
        />
        <input
          type="url"
          value={githubUrl}
          onChange={(e) => setGithubUrl(e.target.value)}
          placeholder="GitHub repository URL"
          className="rounded-lg border border-slate-700 bg-[#090c14] px-3 py-2 text-white focus:border-emerald-500 focus:outline-none"
        />
      </div>
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Your maintainer / legal contact email"
        className="w-full rounded-lg border border-slate-700 bg-[#090c14] px-3 py-2 text-white focus:border-emerald-500 focus:outline-none"
      />
      <textarea
        rows={2}
        required
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder="Reason for opt-out or DMCA removal notice"
        className="w-full rounded-lg border border-slate-700 bg-[#090c14] px-3 py-2 text-white focus:border-emerald-500 focus:outline-none"
      />
      {error && <p className="text-rose-300">{error}</p>}
      {message && <p className="text-emerald-300">{message}</p>}
      <button
        type="submit"
        disabled={busy}
        className="rounded-lg bg-rose-500/80 px-4 py-2 font-semibold text-white hover:bg-rose-500 disabled:opacity-60"
      >
        {busy ? "Processing..." : "Submit Opt-Out / Removal"}
      </button>
    </form>
  );
}
