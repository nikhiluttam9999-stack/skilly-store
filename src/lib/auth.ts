import crypto from "crypto";
import { cookies } from "next/headers";
import { PublicUser, UserRole } from "./types";

export const SESSION_COOKIE_NAME = "skilly_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

function getAuthSecret(): string {
  if (process.env.AUTH_SECRET && process.env.AUTH_SECRET.length >= 16) {
    return process.env.AUTH_SECRET;
  }
  // Deterministic fallback per project so local & zero-config Vercel runs work smoothly
  return crypto
    .createHash("sha256")
    .update(`skilly-store-session:${process.env.VERCEL_PROJECT_ID || "local"}`)
    .digest("hex");
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(originalHex, "hex");
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}

export interface SessionPayload {
  id: string;
  name: string;
  handle: string;
  email: string;
  role: UserRole;
  exp: number;
}

export function createSessionToken(user: PublicUser): string {
  const payload: SessionPayload = {
    id: user.id,
    name: user.name,
    handle: user.handle,
    email: user.email,
    role: user.role,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf-8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined): PublicUser | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;

  const expectedSig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf-8")
    ) as SessionPayload;
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return {
      id: parsed.id,
      name: parsed.name,
      handle: parsed.handle,
      email: parsed.email,
      role: parsed.role,
      createdAt: "",
    };
  } catch {
    return null;
  }
}

export async function getSessionUser(): Promise<PublicUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

const OTP_TTL_MS = 1000 * 60 * 10; // 10 minutes
export type OtpPurpose = "signup" | "login";

interface OtpChallengePayload {
  email: string;
  purpose: OtpPurpose;
  codeHash: string;
  exp: number;
}

export function generateOtpCode(): string {
  return crypto.randomInt(100000, 1000000).toString();
}

function hashOtpCode(email: string, code: string): string {
  return crypto
    .createHmac("sha256", getAuthSecret())
    .update(`${email.trim().toLowerCase()}:${code.trim()}`)
    .digest("hex");
}

export function createOtpChallengeToken(
  email: string,
  purpose: OtpPurpose,
  code: string
): string {
  const cleanEmail = email.trim().toLowerCase();
  const payload: OtpChallengePayload = {
    email: cleanEmail,
    purpose,
    codeHash: hashOtpCode(cleanEmail, code),
    exp: Date.now() + OTP_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf-8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyOtpChallengeToken(input: {
  token: string;
  email: string;
  purpose: OtpPurpose;
  code: string;
}): { ok: boolean; error?: string } {
  const { token, email, purpose, code } = input;
  const parts = (token || "").split(".");
  if (parts.length !== 2) {
    return { ok: false, error: "Invalid verification challenge. Please request a new code." };
  }
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", getAuthSecret())
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { ok: false, error: "Invalid verification token." };
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf-8")
    ) as OtpChallengePayload;

    if (!parsed.exp || parsed.exp < Date.now()) {
      return { ok: false, error: "Verification code expired. Please request a new code." };
    }
    const cleanEmail = email.trim().toLowerCase();
    if (parsed.email !== cleanEmail || parsed.purpose !== purpose) {
      return { ok: false, error: "Email or verification flow mismatch." };
    }

    const candidateHash = Buffer.from(hashOtpCode(cleanEmail, code), "hex");
    const storedHash = Buffer.from(parsed.codeHash, "hex");
    if (
      candidateHash.length !== storedHash.length ||
      !crypto.timingSafeEqual(candidateHash, storedHash)
    ) {
      return { ok: false, error: "Incorrect 6-digit verification code." };
    }

    return { ok: true };
  } catch {
    return { ok: false, error: "Malformed verification token." };
  }
}
