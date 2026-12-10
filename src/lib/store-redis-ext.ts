import crypto from "crypto";
import { isRedisConfigured, redisCommand } from "./redis";
import { Review } from "./types";

const KEY_REVIEWS = "skilly:reviews:v1";
const KEY_INSTALLS = "skilly:installs:v1";
const KEY_BLOCKLIST = "skilly:blocklist:v1";
const KEY_ADMIN_OVERRIDES = "skilly:admin_overrides:v1";
const KEY_TEAMS = "skilly:teams:v1";

export interface AdminListingOverride {
  isFeatured?: boolean;
  isVerified?: boolean;
  deleted?: boolean;
  updatedAt: string;
}

export interface BlocklistEntry {
  key: string;
  slug?: string;
  githubUrl?: string;
  reason: string;
  requestedBy: string;
  createdAt: string;
}

export interface OrgTeamPolicy {
  orgSlug: string;
  orgName: string;
  ownerEmail: string;
  minTrustGrade: "A+" | "A" | "B" | "C";
  requireShaPin: boolean;
  allowedSlugs: string[];
  tokenHash: string;
  tokenPrefix: string;
  createdAt: string;
  updatedAt: string;
}

const memExt = {
  reviews: new Map<string, Review[]>(),
  installs: new Map<string, number>(),
  blocklist: new Map<string, BlocklistEntry>(),
  overrides: new Map<string, AdminListingOverride>(),
  teams: new Map<string, OrgTeamPolicy>(),
};

export async function addPersistentReview(
  slug: string,
  review: Review
): Promise<Review[]> {
  const existing = await getPersistentReviews(slug);
  const next = [review, ...existing].slice(0, 100);
  memExt.reviews.set(slug, next);
  if (isRedisConfigured()) {
    await redisCommand(["HSET", KEY_REVIEWS, slug, JSON.stringify(next)]);
  }
  return next;
}

export async function getPersistentReviews(slug: string): Promise<Review[]> {
  if (isRedisConfigured()) {
    const raw = await redisCommand<string | null>(["HGET", KEY_REVIEWS, slug]);
    if (typeof raw === "string") {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed as Review[];
      } catch {
        // fallback
      }
    }
  }
  return memExt.reviews.get(slug) || [];
}

export async function incrementPersistentInstallCount(slug: string): Promise<number> {
  const nextLocal = (memExt.installs.get(slug) || 0) + 1;
  memExt.installs.set(slug, nextLocal);
  if (isRedisConfigured()) {
    const res = await redisCommand<number>(["HINCRBY", KEY_INSTALLS, slug, 1]);
    if (typeof res === "number") return res;
  }
  return nextLocal;
}

export async function getPersistentInstallDelta(slug: string): Promise<number> {
  if (isRedisConfigured()) {
    const raw = await redisCommand<string | number | null>(["HGET", KEY_INSTALLS, slug]);
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed > 0) return parsed;
  }
  return memExt.installs.get(slug) || 0;
}

export async function setAdminOverridePersistent(
  slug: string,
  patch: Omit<AdminListingOverride, "updatedAt">
): Promise<AdminListingOverride> {
  const prev = await getAdminOverridePersistent(slug);
  const next: AdminListingOverride = {
    ...prev,
    ...patch,
    updatedAt: new Date().toISOString(),
  };
  memExt.overrides.set(slug, next);
  if (isRedisConfigured()) {
    await redisCommand(["HSET", KEY_ADMIN_OVERRIDES, slug, JSON.stringify(next)]);
  }
  return next;
}

export async function getAdminOverridePersistent(
  slug: string
): Promise<AdminListingOverride | null> {
  if (isRedisConfigured()) {
    const raw = await redisCommand<string | null>(["HGET", KEY_ADMIN_OVERRIDES, slug]);
    if (typeof raw === "string") {
      try {
        return JSON.parse(raw) as AdminListingOverride;
      } catch {
        return null;
      }
    }
  }
  return memExt.overrides.get(slug) || null;
}

export async function addBlocklistEntry(entry: Omit<BlocklistEntry, "createdAt">): Promise<BlocklistEntry> {
  const record: BlocklistEntry = { ...entry, createdAt: new Date().toISOString() };
  memExt.blocklist.set(record.key, record);
  if (isRedisConfigured()) {
    await redisCommand(["HSET", KEY_BLOCKLIST, record.key, JSON.stringify(record)]);
  }
  return record;
}

export async function listBlockedKeys(): Promise<Set<string>> {
  const keys = new Set<string>(memExt.blocklist.keys());
  if (isRedisConfigured()) {
    const raw = await redisCommand<Record<string, string> | string[] | null>([
      "HGETALL",
      KEY_BLOCKLIST,
    ]);
    if (Array.isArray(raw)) {
      for (let i = 0; i < raw.length; i += 2) {
        if (raw[i]) keys.add(raw[i].toLowerCase());
      }
    } else if (raw && typeof raw === "object") {
      for (const k of Object.keys(raw)) {
        keys.add(k.toLowerCase());
      }
    }
  }
  return keys;
}

export async function isListingBlockedPersistent(
  slug: string,
  githubUrl?: string
): Promise<boolean> {
  const blocked = await listBlockedKeys();
  if (blocked.has(`slug:${slug.toLowerCase()}`)) return true;
  if (githubUrl) {
    const cleanUrl = githubUrl.trim().toLowerCase().replace(/\/+$/, "");
    if (blocked.has(`repo:${cleanUrl}`)) return true;
  }
  return false;
}

function hashOrgToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export async function upsertTeamPolicy(input: {
  orgSlug: string;
  orgName: string;
  ownerEmail: string;
  minTrustGrade: "A+" | "A" | "B" | "C";
  requireShaPin: boolean;
  allowedSlugs: string[];
  rotateToken?: boolean;
}): Promise<{ policy: OrgTeamPolicy; plainToken?: string }> {
  const cleanSlug = input.orgSlug
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  const existing = await getTeamPolicyBySlug(cleanSlug);
  const now = new Date().toISOString();

  let plainToken: string | undefined;
  let tokenHash = existing?.tokenHash || "";
  let tokenPrefix = existing?.tokenPrefix || "";
  if (!existing || input.rotateToken) {
    plainToken = `sk_org_${crypto.randomBytes(18).toString("hex")}`;
    tokenHash = hashOrgToken(plainToken);
    tokenPrefix = `${plainToken.slice(0, 12)}...`;
  }

  const policy: OrgTeamPolicy = {
    orgSlug: cleanSlug,
    orgName: input.orgName.trim().slice(0, 80) || cleanSlug,
    ownerEmail: input.ownerEmail.trim().toLowerCase(),
    minTrustGrade: input.minTrustGrade,
    requireShaPin: input.requireShaPin,
    allowedSlugs: [...new Set(input.allowedSlugs.map((s) => s.trim()).filter(Boolean))].slice(0, 200),
    tokenHash,
    tokenPrefix,
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  };

  memExt.teams.set(cleanSlug, policy);
  if (isRedisConfigured()) {
    await redisCommand(["HSET", KEY_TEAMS, cleanSlug, JSON.stringify(policy)]);
  }
  return { policy, ...(plainToken ? { plainToken } : {}) };
}

export async function getTeamPolicyBySlug(
  orgSlug: string
): Promise<OrgTeamPolicy | null> {
  const clean = orgSlug.trim().toLowerCase();
  if (!clean) return null;
  if (isRedisConfigured()) {
    const raw = await redisCommand<string | null>(["HGET", KEY_TEAMS, clean]);
    if (typeof raw === "string") {
      try {
        return JSON.parse(raw) as OrgTeamPolicy;
      } catch {
        return null;
      }
    }
  }
  return memExt.teams.get(clean) || null;
}

export async function listTeamsForOwner(ownerEmail: string): Promise<OrgTeamPolicy[]> {
  const clean = ownerEmail.trim().toLowerCase();
  const bySlug = new Map<string, OrgTeamPolicy>(memExt.teams);
  if (isRedisConfigured()) {
    const raw = await redisCommand<Record<string, string> | string[] | null>([
      "HGETALL",
      KEY_TEAMS,
    ]);
    const parseAndAdd = (val: string) => {
      try {
        const parsed = JSON.parse(val) as OrgTeamPolicy;
        if (parsed?.orgSlug) bySlug.set(parsed.orgSlug, parsed);
      } catch {}
    };
    if (Array.isArray(raw)) {
      for (let i = 1; i < raw.length; i += 2) parseAndAdd(raw[i]);
    } else if (raw && typeof raw === "object") {
      for (const v of Object.values(raw)) parseAndAdd(v);
    }
  }
  return [...bySlug.values()].filter((p) => p.ownerEmail === clean);
}

export async function verifyOrgTokenForSlug(
  orgSlug: string,
  bearerToken: string
): Promise<OrgTeamPolicy | null> {
  const policy = await getTeamPolicyBySlug(orgSlug);
  if (!policy || !bearerToken) return null;
  const candidateHash = hashOrgToken(bearerToken.trim());
  const a = Buffer.from(candidateHash, "hex");
  const b = Buffer.from(policy.tokenHash, "hex");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }
  return policy;
}

const KEY_TAKEDOWN_TICKETS = "skilly:takedown_tickets:v1";
const KEY_TEAM_USAGE = "skilly:team_usage:v1";

export const RESERVED_ORG_SLUGS = new Set([
  "anthropic",
  "openai",
  "vercel",
  "google",
  "github",
  "cursor",
  "windsurf",
  "cloudflare",
  "stripe",
  "polar",
  "skilly",
  "skilly-store",
  "lupix",
  "admin",
  "official",
]);

export interface TakedownTicket {
  id: string;
  slug?: string;
  githubUrl?: string;
  reason: string;
  requestedBy: string;
  status: "pending" | "approved";
  createdAt: string;
}

export async function saveTakedownTicket(
  input: Omit<TakedownTicket, "id" | "createdAt">
): Promise<TakedownTicket> {
  const ticket: TakedownTicket = {
    ...input,
    id: `td-${Date.now().toString(36)}-${crypto.randomBytes(3).toString("hex")}`,
    createdAt: new Date().toISOString(),
  };
  if (isRedisConfigured()) {
    await redisCommand(["HSET", KEY_TAKEDOWN_TICKETS, ticket.id, JSON.stringify(ticket)]);
  }
  return ticket;
}

export async function incrementTeamVerifyUsage(orgSlug: string): Promise<number> {
  const monthKey = `${orgSlug}:${new Date().toISOString().slice(0, 7)}`;
  const prev = (memExt.installs.get(`team:${monthKey}`) || 0) + 1;
  memExt.installs.set(`team:${monthKey}`, prev);
  if (isRedisConfigured()) {
    const res = await redisCommand<number>(["HINCRBY", KEY_TEAM_USAGE, monthKey, 1]);
    if (typeof res === "number") return res;
  }
  return prev;
}

export function computeContentSha256(parts: {
  slug: string;
  githubUrl: string;
  readmeMarkdown: string;
  trustScore: number;
}): string {
  return crypto
    .createHash("sha256")
    .update(
      `${parts.slug}|${parts.githubUrl}|${parts.trustScore}|${parts.readmeMarkdown || ""}`
    )
    .digest("hex");
}
