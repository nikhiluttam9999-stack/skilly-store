import {
  decryptAtRest,
  encryptAtRest,
  findVaultUser,
  hmacEmailIndex,
} from "./auth";
import {
  findUserByEmail,
  listLocalUsers,
  toPublicUser,
  upsertUser,
} from "./db";
import {
  isRedisConfigured,
  redisCommand,
  redisCommandStrict,
} from "./redis";
import { PublicUser, UserRecord } from "./types";

const REDIS_USERS_LEGACY_KEY = "skilly:users:v1";
const REDIS_USERS_ENC_KEY = "skilly:users:v2";

// In-memory rate-limit fallback when Redis is absent in local dev
const memRateLimits = new Map<string, { count: number; resetAt: number }>();

export function isExternalUserStoreConfigured(): boolean {
  return isRedisConfigured();
}

/**
 * Checks whether an auth action is within rate limits (Redis-backed in prod).
 */
export async function checkAuthRateLimit(
  bucketKey: string,
  maxAttempts: number,
  windowSec: number
): Promise<{ allowed: boolean; retryAfterSec: number }> {
  const key = `skilly:rl:${bucketKey}`;
  if (isRedisConfigured()) {
    const count = await redisCommand<number>(["INCR", key]);
    if (typeof count === "number") {
      if (count === 1) {
        await redisCommand(["EXPIRE", key, windowSec]);
      } else if (count > maxAttempts) {
        const ttl = await redisCommand<number>(["TTL", key]);
        if (typeof ttl === "number" && ttl < 0) {
          await redisCommand(["EXPIRE", key, windowSec]);
        }
        return {
          allowed: false,
          retryAfterSec: Math.max(1, typeof ttl === "number" && ttl > 0 ? ttl : windowSec),
        };
      }
      return { allowed: true, retryAfterSec: 0 };
    }
  }

  const now = Date.now();
  const entry = memRateLimits.get(key);
  if (!entry || entry.resetAt <= now) {
    memRateLimits.set(key, { count: 1, resetAt: now + windowSec * 1000 });
    return { allowed: true, retryAfterSec: 0 };
  }
  entry.count += 1;
  if (entry.count > maxAttempts) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }
  return { allowed: true, retryAfterSec: 0 };
}

export async function clearAuthRateLimit(bucketKey: string): Promise<void> {
  const key = `skilly:rl:${bucketKey}`;
  memRateLimits.delete(key);
  if (isRedisConfigured()) {
    await redisCommand(["DEL", key]);
  }
}

export async function deleteUserAccount(email: string): Promise<void> {
  const clean = email.trim().toLowerCase();
  if (!clean) return;
  if (isRedisConfigured()) {
    await redisCommand(["HDEL", REDIS_USERS_ENC_KEY, hmacEmailIndex(clean)]);
    await redisCommand(["HDEL", REDIS_USERS_LEGACY_KEY, clean]);
  }
}

export async function getStoredUserByEmail(
  email: string
): Promise<UserRecord | null> {
  const clean = email.trim().toLowerCase();
  if (!clean) return null;

  // 1. Check AES-256-GCM encrypted store (HMAC-indexed, zero plaintext PII in Redis)
  const fieldKey = hmacEmailIndex(clean);
  const encRemote = await redisCommand<string>([
    "HGET",
    REDIS_USERS_ENC_KEY,
    fieldKey,
  ]);
  if (typeof encRemote === "string" && encRemote.length > 0) {
    const decrypted = decryptAtRest<UserRecord>(encRemote, "user-at-rest");
    if (decrypted && decrypted.email) {
      return upsertUser(decrypted);
    }
  }

  // 2. Fallback & auto-migrate any legacy plaintext entry in skilly:users:v1
  const rawLegacy = await redisCommand<string>([
    "HGET",
    REDIS_USERS_LEGACY_KEY,
    clean,
  ]);
  if (typeof rawLegacy === "string" && rawLegacy.length > 0) {
    try {
      const parsed = JSON.parse(rawLegacy) as UserRecord;
      if (parsed && parsed.email) {
        const migrated = await saveStoredUser(parsed);
        await redisCommand(["HDEL", REDIS_USERS_LEGACY_KEY, clean]);
        return migrated;
      }
    } catch {
      // ignore malformed legacy entry
    }
  }

  return findUserByEmail(clean);
}

export async function saveStoredUser(record: UserRecord): Promise<UserRecord> {
  const normalized: UserRecord = {
    ...record,
    email: record.email.trim().toLowerCase(),
    updatedAt: record.updatedAt || new Date().toISOString(),
  };

  if (isRedisConfigured()) {
    const fieldKey = hmacEmailIndex(normalized.email);
    const envelope = encryptAtRest(normalized, "user-at-rest");
    const writeRes = await redisCommandStrict([
      "HSET",
      REDIS_USERS_ENC_KEY,
      fieldKey,
      envelope,
    ]);
    if (!writeRes.ok) {
      throw new Error(
        `Unable to persist user securely in Redis: ${writeRes.error || "write failed"}`
      );
    }
    // Remove any leftover plaintext copy from v1
    await redisCommand(["HDEL", REDIS_USERS_LEGACY_KEY, normalized.email]);
  }

  return upsertUser(normalized);
}

function getTimestampMs(record: UserRecord): number {
  const raw = record.updatedAt || record.createdAt || "";
  const ms = Date.parse(raw);
  return Number.isFinite(ms) ? ms : 0;
}

/**
 * Resolves a user across encrypted persistent storage (Upstash/KV if configured,
 * otherwise local/ephemeral JSON) and the encrypted browser credential vault.
 */
export async function resolveUserRecord(
  email: string,
  vaultToken?: string
): Promise<UserRecord | null> {
  const clean = email.trim().toLowerCase();
  const serverRecord = await getStoredUserByEmail(clean);
  const vaultRecord = findVaultUser(vaultToken, clean);

  if (!serverRecord && vaultRecord) {
    return saveStoredUser(vaultRecord);
  }

  if (serverRecord && vaultRecord) {
    // Upgrade OTP-only placeholder if the vault holds a real user password
    if (serverRecord.hasPassword === false && vaultRecord.hasPassword !== false) {
      return saveStoredUser({
        ...vaultRecord,
        role: serverRecord.role === "admin" ? "admin" : vaultRecord.role,
      });
    }

    // In ephemeral serverless mode (no external Redis/KV), a newer reset/signup
    // in the encrypted vault supersedes an older container's stale cache
    if (
      !isExternalUserStoreConfigured() &&
      vaultRecord.hasPassword !== false &&
      getTimestampMs(vaultRecord) > getTimestampMs(serverRecord)
    ) {
      return saveStoredUser({
        ...vaultRecord,
        role: serverRecord.role === "admin" ? "admin" : vaultRecord.role,
      });
    }
  }

  return serverRecord;
}

/**
 * Lists all registered users (public fields only — never password hashes)
 * from encrypted Redis/KV when configured, merged with local JSON cache.
 */
export async function listStoredUsers(): Promise<PublicUser[]> {
  const byEmail = new Map<string, UserRecord>();
  for (const u of listLocalUsers()) {
    if (u.email) byEmail.set(u.email.toLowerCase(), u);
  }

  const encList = await redisCommand<string[]>(["HVALS", REDIS_USERS_ENC_KEY]);
  if (Array.isArray(encList)) {
    for (const envelope of encList) {
      const decrypted = decryptAtRest<UserRecord>(envelope, "user-at-rest");
      if (decrypted && decrypted.email) {
        byEmail.set(decrypted.email.toLowerCase(), decrypted);
      }
    }
  }

  const rawLegacyList = await redisCommand<string[]>([
    "HVALS",
    REDIS_USERS_LEGACY_KEY,
  ]);
  if (Array.isArray(rawLegacyList)) {
    for (const raw of rawLegacyList) {
      try {
        const parsed = JSON.parse(raw) as UserRecord;
        if (parsed && parsed.email && !byEmail.has(parsed.email.toLowerCase())) {
          byEmail.set(parsed.email.toLowerCase(), parsed);
        }
      } catch {
        // ignore malformed entry
      }
    }
  }

  return [...byEmail.values()]
    .sort((a, b) => getTimestampMs(b) - getTimestampMs(a))
    .map(toPublicUser);
}
