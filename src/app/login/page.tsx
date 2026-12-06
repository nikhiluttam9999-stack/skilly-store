"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Blocks,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { UserRole } from "@/lib/types";

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawNext = searchParams.get("next") || "";
  const nextPath =
    rawNext.startsWith("/") && !rawNext.startsWith("//") && !rawNext.startsWith("/\\")
      ? rawNext
      : "";
  const initialMode = searchParams.get("mode") === "signup" ? "signup" : "login";

  const [mode, setMode] = useState<"login" | "signup" | "reset">(initialMode);
  const [loginMethod, setLoginMethod] = useState<"otp" | "password">("otp");

  const [name, setName] = useState("");
  const [handle, setHandle] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<UserRole>("user");

  // 6-digit OTP verification state
  const [otpStep, setOtpStep] = useState<"idle" | "sent">("idle");
  const [otpCode, setOtpCode] = useState("");
  const [challengeToken, setChallengeToken] = useState("");
  const [previewCode, setPreviewCode] = useState<string | null>(null);
  const [deliveryNotice, setDeliveryNotice] = useState<string | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => {
        if (data.user) {
          router.replace(nextPath || "/");
        }
      })
      .catch(() => {});
  }, [nextPath, router]);

  const resetOtpFlow = () => {
    setOtpStep("idle");
    setOtpCode("");
    setChallengeToken("");
    setPreviewCode(null);
    setDeliveryNotice(null);
    setError(null);
  };

  const requestCode = async (purpose: "signup" | "login" | "reset") => {
    setBusy(true);
    setError(null);
    setPreviewCode(null);
    setDeliveryNotice(null);

    try {
      const res = await fetch("/api/auth/send-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, purpose }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not send verification code.");
        return;
      }

      setChallengeToken(data.challengeToken);
      setOtpStep("sent");
      if (data.delivered) {
        setDeliveryNotice(
          `A 6-digit verification code has been emailed to ${email}.`
        );
      } else {
        setPreviewCode(data.previewCode || null);
        setDeliveryNotice(
          "Preview Mode: Add RESEND_API_KEY or GMAIL_USER + GMAIL_APP_PASSWORD in Vercel Env Vars to send live emails."
        );
      }
    } catch {
      setError("Network error sending verification code.");
    } finally {
      setBusy(false);
    }
  };

  const completeAuthSuccess = (userRole?: UserRole) => {
    window.dispatchEvent(new Event("skilly-auth-changed"));
    const destination =
      nextPath ||
      (userRole === "admin"
        ? "/dashboard"
        : userRole === "creator"
          ? "/submit"
          : "/");
    router.push(destination);
    router.refresh();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Step 1 of OTP login, Sign Up, or Password Reset: send 6-digit email code first
    if (
      (mode === "signup" || mode === "reset" || loginMethod === "otp") &&
      otpStep === "idle"
    ) {
      if (mode === "signup" && password !== confirmPassword) {
        setError("Passwords do not match. Please re-enter the exact same password.");
        return;
      }
      await requestCode(mode);
      return;
    }

    if (mode === "reset" && password !== confirmPassword) {
      setError("Passwords do not match. Please re-enter your new password.");
      return;
    }

    setBusy(true);
    try {
      if (mode === "login") {
        const payload =
          loginMethod === "otp"
            ? { method: "otp", email, code: otpCode, challengeToken }
            : { method: "password", email, password };

        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Sign in failed.");
          return;
        }
        completeAuthSuccess(data.user?.role);
      } else if (mode === "reset") {
        const res = await fetch("/api/auth/reset-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email,
            newPassword: password,
            code: otpCode,
            challengeToken,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Password reset failed.");
          return;
        }
        completeAuthSuccess(data.user?.role);
      } else {
        const res = await fetch("/api/auth/signup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name,
            handle,
            email,
            password,
            role,
            code: otpCode,
            challengeToken,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Account verification failed.");
          return;
        }
        completeAuthSuccess(data.user?.role);
      }
    } catch {
      setError("Network error while verifying.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md space-y-6 py-6">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back to Skilly Store</span>
      </Link>

      <div className="rounded-3xl border border-slate-800 bg-[#111622] p-6 sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-indigo-600">
            <Blocks className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">
              {mode === "login"
                ? "Sign in to Skilly Store"
                : mode === "reset"
                  ? "Reset or set password"
                  : "Create your account"}
            </h1>
            <p className="text-xs text-slate-400">
              {mode === "login"
                ? "Sign in with a 6-digit email code or your password."
                : mode === "reset"
                  ? "Verify your email with a 6-digit code to set a new password."
                  : "Verify your email with a 6-digit code to join Skilly Store."}
            </p>
          </div>
        </div>

        {/* Sign In / Sign Up Switcher */}
        <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-[#090c14] p-1">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setConfirmPassword("");
              resetOtpFlow();
            }}
            className={`rounded-lg py-2 text-xs font-semibold transition ${
              mode === "login" || mode === "reset"
                ? "bg-emerald-500 text-slate-950"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("signup");
              setConfirmPassword("");
              resetOtpFlow();
            }}
            className={`rounded-lg py-2 text-xs font-semibold transition ${
              mode === "signup"
                ? "bg-emerald-500 text-slate-950"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Sign Up
          </button>
        </div>

        {/* Sign In Method Toggle (Email Code vs Password) */}
        {mode === "login" && otpStep === "idle" && (
          <div className="mb-5 flex gap-2 text-xs">
            <button
              type="button"
              onClick={() => {
                setLoginMethod("otp");
                setError(null);
              }}
              className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border py-2 font-medium transition ${
                loginMethod === "otp"
                  ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-300"
                  : "border-slate-800 bg-[#090c14] text-slate-400 hover:text-white"
              }`}
            >
              <Mail className="h-3.5 w-3.5" />
              <span>Email Code</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setLoginMethod("password");
                setError(null);
              }}
              className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border py-2 font-medium transition ${
                loginMethod === "password"
                  ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-300"
                  : "border-slate-800 bg-[#090c14] text-slate-400 hover:text-white"
              }`}
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span>Password</span>
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {otpStep === "idle" ? (
            <>
              {mode === "signup" && (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      name="name"
                      required
                      autoComplete="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex Rivera"
                      className="w-full rounded-xl border border-slate-700 bg-[#090c14] px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      Public Handle (optional)
                    </label>
                    <input
                      type="text"
                      name="handle"
                      autoComplete="nickname"
                      value={handle}
                      onChange={(e) => setHandle(e.target.value)}
                      placeholder="alexdev"
                      className="w-full rounded-xl border border-slate-700 bg-[#090c14] px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Email Address *
                </label>
                <input
                  type="email"
                  name="email"
                  required
                  autoComplete={mode === "login" ? "username" : "email"}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-slate-700 bg-[#090c14] px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              {(mode === "signup" ||
                (mode === "login" && loginMethod === "password")) && (
                <>
                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label className="block text-xs font-medium text-slate-300">
                        Password *
                      </label>
                      {mode === "login" && (
                        <button
                          type="button"
                          onClick={() => {
                            setMode("reset");
                            setPassword("");
                            setConfirmPassword("");
                            resetOtpFlow();
                          }}
                          className="text-[11px] font-medium text-emerald-400 hover:text-emerald-300"
                        >
                          Forgot or set password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        name="password"
                        required
                        minLength={6}
                        autoComplete={
                          mode === "signup" ? "new-password" : "current-password"
                        }
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Minimum 6 characters"
                        className="w-full rounded-xl border border-slate-700 bg-[#090c14] px-3.5 py-2.5 pr-10 text-sm text-white focus:border-emerald-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={
                          showPassword ? "Hide password" : "Show password"
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {mode === "signup" && (
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-300">
                        Confirm Password *
                      </label>
                      <input
                        type={showPassword ? "text" : "password"}
                        name="confirmPassword"
                        required
                        minLength={6}
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter your password"
                        className="w-full rounded-xl border border-slate-700 bg-[#090c14] px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                  )}
                </>
              )}

              {mode === "signup" && (
                <div className="space-y-2">
                  <label className="block text-xs font-medium text-slate-300">
                    Account Type
                  </label>
                  <div className="grid gap-2">
                    <button
                      type="button"
                      onClick={() => setRole("user")}
                      className={`rounded-xl border px-3.5 py-2.5 text-left text-xs transition ${
                        role === "user"
                          ? "border-emerald-500/60 bg-emerald-500/10 text-white"
                          : "border-slate-800 bg-[#090c14] text-slate-400 hover:border-slate-700"
                      }`}
                    >
                      <span className="font-semibold text-white">Member</span> —
                      Browse, install &amp; write reviews
                    </button>

                    <button
                      type="button"
                      onClick={() => setRole("creator")}
                      className={`rounded-xl border px-3.5 py-2.5 text-left text-xs transition ${
                        role === "creator"
                          ? "border-emerald-500/60 bg-emerald-500/10 text-white"
                          : "border-slate-800 bg-[#090c14] text-slate-400 hover:border-slate-700"
                      }`}
                    >
                      <span className="font-semibold text-white">Creator</span> —
                      Publish skills, plugins &amp; MCPs
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="space-y-4">
              {/* Keep credentials attached for password managers during OTP confirmation */}
              {mode === "signup" && (
                <div className="sr-only" aria-hidden="true">
                  <input
                    type="email"
                    name="email"
                    readOnly
                    tabIndex={-1}
                    autoComplete="username"
                    value={email}
                  />
                  <input
                    type="password"
                    name="password"
                    readOnly
                    tabIndex={-1}
                    autoComplete="new-password"
                    value={password}
                  />
                </div>
              )}

              {deliveryNotice && (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs leading-relaxed text-emerald-200">
                  {deliveryNotice}
                </div>
              )}

              {previewCode && (
                <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-center">
                  <p className="text-[11px] uppercase tracking-wider text-amber-300">
                    Preview Verification Code
                  </p>
                  <p className="mt-1 font-mono text-2xl font-bold tracking-[0.3em] text-white">
                    {previewCode}
                  </p>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-300">
                  Enter 6-Digit Email Code *
                </label>
                <input
                  type="text"
                  name="otp"
                  autoComplete="one-time-code"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  required
                  autoFocus
                  value={otpCode}
                  onChange={(e) =>
                    setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  placeholder="123456"
                  className="w-full rounded-xl border border-slate-700 bg-[#090c14] px-4 py-3 text-center font-mono text-xl tracking-[0.4em] text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              {mode === "reset" && (
                <>
                  <input
                    type="email"
                    name="email"
                    readOnly
                    tabIndex={-1}
                    autoComplete="username"
                    value={email}
                    className="sr-only"
                    aria-hidden="true"
                  />
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      New Password *
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        name="password"
                        required
                        minLength={6}
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Minimum 6 characters"
                        className="w-full rounded-xl border border-slate-700 bg-[#090c14] px-3.5 py-2.5 pr-10 text-sm text-white focus:border-emerald-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={
                          showPassword ? "Hide password" : "Show password"
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      Confirm New Password *
                    </label>
                    <input
                      type={showPassword ? "text" : "password"}
                      name="confirmPassword"
                      required
                      minLength={6}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter your new password"
                      className="w-full rounded-xl border border-slate-700 bg-[#090c14] px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </>
              )}

              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={resetOtpFlow}
                  className="text-slate-400 hover:text-white"
                >
                  Change email
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => requestCode(mode)}
                  className="font-medium text-emerald-400 hover:text-emerald-300 disabled:opacity-50"
                >
                  Resend code
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-slate-950 transition hover:bg-emerald-400 disabled:opacity-60"
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : otpStep === "sent" ? (
              <ShieldCheck className="h-4 w-4" />
            ) : mode === "login" && loginMethod === "password" ? (
              <Lock className="h-4 w-4" />
            ) : mode === "signup" ? (
              <UserPlus className="h-4 w-4" />
            ) : (
              <Mail className="h-4 w-4" />
            )}
            <span>
              {busy
                ? "Please wait..."
                : otpStep === "sent"
                  ? mode === "signup"
                    ? "Verify Email & Create Account"
                    : mode === "reset"
                      ? "Save Password & Sign In"
                      : "Verify Code & Sign In"
                  : mode === "login" && loginMethod === "password"
                    ? "Sign In"
                    : mode === "reset"
                      ? "Send 6-Digit Reset Code"
                      : "Send 6-Digit Code"}
            </span>
          </button>

          {mode === "reset" && (
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setLoginMethod("password");
                setConfirmPassword("");
                resetOtpFlow();
              }}
              className="w-full text-center text-xs text-slate-400 hover:text-white"
            >
              ← Back to Sign In
            </button>
          )}
        </form>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="py-16 text-center text-sm text-slate-400">
          Loading sign in...
        </div>
      }
    >
      <LoginFormInner />
    </Suspense>
  );
}
