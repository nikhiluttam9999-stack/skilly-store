import { findVaultUser } from "./auth";
import {
  findUserByEmail,
  listLocalUsers,
  toPublicUser,
  upsertUser,
} from "./db";
import { isRedisConfigured, redisCommand } from "./redis";
import { PublicUser, UserRecord } from "./types";

const REDIS_USERS_KEY = "skilly:users:v1";

export function isExternalUserStoreConfigured(): boolean {
  return isRedisConfigured();
}

export async function getStoredUserByEmail(
  email: string
): Promise<UserRecord | null> {
  const clean = email.trim().toLowerCase();
  if (!clean) return null;

  const rawRemote = await redisCommand<string>(["HGET", REDIS_USERS_KEY, clean]);
  if (typeof rawRemote === "string" && rawRemote.length > 0) {
    try {
      const parsed = JSON.parse(rawRemote) as UserRecord;
      if (parsed && parsed.email) {
        return upsertUser(parsed);
      }
    } catch {
      // ignore malformed remote entry and check local cache
    }
  }

  return findUserByEmail(clean);
}

export async function saveStoredUser(record: UserRecord): Promise<UserRecord> {
  const saved = upsertUser(record);
  await redisCommand([
    "HSET",
    REDIS_USERS_KEY,
    saved.email.toLowerCase(),
    JSON.stringify(saved),
  ]);
  return saved;
}

function getTimestampMs(record: UserRecord): number {
  const raw = record.updatedAt || record.createdAt || "";
  const ms = Date.parse(raw);
  return Number.isFinite(ms) ? ms : 0;
}

/**
 * Resolves a user across persistent server storage (Upstash/KV if configured,
 * otherwise local/ephemeral JSON) and the encrypted browser credential vault.
 * Guarantees credentials survive Vercel serverless function isolation & redeploys.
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
 * from external Redis/KV when configured, merged with local JSON cache.
 */
export async function listStoredUsers(): Promise<PublicUser[]> {
  const byEmail = new Map<string, UserRecord>();
  for (const u of listLocalUsers()) {
    if (u.email) byEmail.set(u.email.toLowerCase(), u);
  }

  const rawList = await redisCommand<string[]>(["HVALS", REDIS_USERS_KEY]);
  if (Array.isArray(rawList)) {
    for (const raw of rawList) {
      try {
        const parsed = JSON.parse(raw) as UserRecord;
        if (parsed && parsed.email) {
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
