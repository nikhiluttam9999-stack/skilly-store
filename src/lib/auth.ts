import crypto from "crypto";
import { cookies } from "next/headers";
import type { NextRequest, NextResponse } from "next/server";
import { PublicUser, UserRecord, UserRole } from "./types";

export function getClientIp(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) {
    return fwd.split(",")[0].trim() || "unknown";
  }
  return req.headers.get("x-real-ip")?.trim() || "unknown";
}

export const SESSION_COOKIE_NAME = "skilly_session";
export const CRED_VAULT_COOKIE_NAME = "skilly_cred_vault";
export const CRED_VAULT_TTL_SEC = 60 * 60 * 24 * 180; // 180 days
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

const DUMMY_SALT = "00112233445566778899aabbccddeeff";

function getAuthSecret(): string {
  if (process.env.AUTH_SECRET && process.env.AUTH_SECRET.length >= 16) {
    return process.env.AUTH_SECRET;
  }
  // Fallback ONLY for local zero-config runs; production should always set AUTH_SECRET
  return crypto
    .createHash("sha256")
    .update(`skilly-store-session:${process.env.VERCEL_PROJECT_ID || "local"}`)
    .digest("hex");
}

function deriveKey(purpose: string): Buffer {
  return crypto
    .createHash("sha256")
    .update(`${purpose}:${getAuthSecret()}`)
    .digest();
}

export function hmacEmailIndex(email: string): string {
  return crypto
    .createHmac("sha256", deriveKey("email-index"))
    .update(email.trim().toLowerCase())
    .digest("hex");
}

export function encryptAtRest(data: unknown, purpose = "user-at-rest"): string {
  const key = deriveKey(purpose);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify(data), "utf-8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64url")}.${tag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

export function decryptAtRest<T>(
  envelope: string | undefined,
  purpose = "user-at-rest"
): T | null {
  if (!envelope) return null;
  const parts = envelope.split(".");
  if (parts.length !== 3) return null;
  try {
    const key = deriveKey(purpose);
    const iv = Buffer.from(parts[0], "base64url");
    const tag = Buffer.from(parts[1], "base64url");
    const encrypted = Buffer.from(parts[2], "base64url");
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([
      decipher.update(encrypted),
      decipher.final(),
    ]).toString("utf-8");
    return JSON.parse(decrypted) as T;
  } catch {
    return null;
  }
}

export function hashPassword(password: string): string {
  const normalized = password.normalize("NFKC");
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto
    .scryptSync(normalized, salt, 64, { N: 16384, r: 8, p: 1 })
    .toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  try {
    const parts = (storedHash || "").split(":");
    if (parts.length !== 2) return false;
    const [salt, originalHex] = parts;
    if (!salt || !originalHex) return false;
    const original = Buffer.from(originalHex, "hex");
    if (original.length !== 64) return false;

    const normalized = password.normalize("NFKC");
    const derived = crypto.scryptSync(normalized, salt, 64, {
      N: 16384,
      r: 8,
      p: 1,
    });
    if (crypto.timingSafeEqual(derived, original)) return true;

    if (normalized !== password) {
      const legacyDerived = crypto.scryptSync(password, salt, 64, {
        N: 16384,
        r: 8,
        p: 1,
      });
      return crypto.timingSafeEqual(legacyDerived, original);
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Constant-time dummy work when an account lookup misses so attackers
 * cannot enumerate registered emails via password verification latency.
 */
export function burnDummyPasswordCheck(password: string): void {
  try {
    crypto.scryptSync(password.normalize("NFKC"), DUMMY_SALT, 64, {
      N: 16384,
      r: 8,
      p: 1,
    });
  } catch {
    // ignore
  }
}

export function sealCredentialVault(records: UserRecord[]): string {
  const compact = records.slice(0, 3).map((r) => ({
    id: r.id,
    name: r.name,
    handle: r.handle,
    email: r.email.trim().toLowerCase(),
    passwordHash: r.passwordHash,
    hasPassword: r.hasPassword !== false,
    role: r.role,
    emailVerified: Boolean(r.emailVerified),
    createdAt: r.createdAt,
    updatedAt: r.updatedAt || r.createdAt,
  }));
  return encryptAtRest(compact, "skilly-cred-vault");
}

export function unsealCredentialVault(token: string | undefined): UserRecord[] {
  const parsed = decryptAtRest<UserRecord[]>(token, "skilly-cred-vault");
  return Array.isArray(parsed) ? parsed : [];
}

export function mergeCredentialVault(
  existingToken: string | undefined,
  record: UserRecord
): string {
  const cleanEmail = record.email.trim().toLowerCase();
  const existing = unsealCredentialVault(existingToken).filter(
    (u) => u.email.trim().toLowerCase() !== cleanEmail
  );
  return sealCredentialVault([{ ...record, email: cleanEmail }, ...existing]);
}

export function findVaultUser(
  existingToken: string | undefined,
  email: string
): UserRecord | null {
  const cleanEmail = email.trim().toLowerCase();
  return (
    unsealCredentialVault(existingToken).find(
      (u) => u.email.trim().toLowerCase() === cleanEmail
    ) || null
  );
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
export type OtpPurpose = "signup" | "login" | "reset";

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

export function attachAuthCookies(
  res: NextResponse,
  sessionUser: PublicUser,
  vaultRecord?: UserRecord | null,
  existingVaultToken?: string
): void {
  const isProd = process.env.NODE_ENV === "production";
  const token = createSessionToken(sessionUser);
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  if (vaultRecord && vaultRecord.hasPassword !== false) {
    const sealed = mergeCredentialVault(existingVaultToken, vaultRecord);
    res.cookies.set(CRED_VAULT_COOKIE_NAME, sealed, {
      httpOnly: true,
      sameSite: "lax",
      secure: isProd,
      path: "/",
      maxAge: CRED_VAULT_TTL_SEC,
    });
  }
}
