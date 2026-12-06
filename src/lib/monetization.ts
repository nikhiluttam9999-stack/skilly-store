import { getAdSlots, getListingBySlug, trackAdEvent, updateAdSlot } from "./db";
import { parseGitHubSlug } from "./github";
import { isRedisConfigured, redisCommand } from "./redis";
import { SEED_DATABASE } from "./seed";
import {
  AdSlot,
  CreatorClaim,
  CreatorLedgerEntry,
  CreatorPayoutProfile,
  CreatorPayoutRequest,
  Listing,
  MonetizationConfig,
} from "./types";

const KEY_CONFIG = "skilly:monetization:config:v1";
const KEY_ADSLOTS = "skilly:monetization:adslots:v1";
const KEY_CLAIMS = "skilly:creator:claims:v1";
const KEY_PROFILES = "skilly:creator:profiles:v1";
const KEY_LEDGER = "skilly:creator:ledger:v1";
const KEY_PAYOUTS = "skilly:creator:payouts:v1";
const KEY_CUSTOM_LISTINGS = "skilly:custom:listings:v1";

const DEFAULT_CONFIG: MonetizationConfig = {
  creatorSharePct: 70,
  sponsorEcpmUsd: 4.0,
  minPayoutUsd: 10,
};

// Local fallback store when Redis env vars are absent in local dev/build
const memFallback = {
  config: null as MonetizationConfig | null,
  claims: new Map<string, CreatorClaim>(),
  profiles: new Map<string, CreatorPayoutProfile>(),
  ledger: new Map<string, CreatorLedgerEntry>(),
  payouts: new Map<string, CreatorPayoutRequest>(),
  customListings: new Map<string, Listing>(),
  dedupKeys: new Set<string>(),
};

// In-process per-key mutex chains to serialize read-modify-write cycles
const keyLocks = new Map<string, Promise<void>>();

async function withKeyLock<T>(lockKey: string, fn: () => Promise<T>): Promise<T> {
  const previous = keyLocks.get(lockKey) ?? Promise.resolve();
  let release!: () => void;
  const next = new Promise<void>((resolve) => {
    release = resolve;
  });
  const chained = previous.then(() => next);
  keyLocks.set(lockKey, chained);
  await previous;
  try {
    return await fn();
  } finally {
    release();
    if (keyLocks.get(lockKey) === chained) {
      keyLocks.delete(lockKey);
    }
  }
}

async function getRedisHashAll<T>(key: string): Promise<T[]> {
  const raw = await redisCommand<string[]>(["HVALS", key]);
  if (!Array.isArray(raw)) return [];
  const out: T[] = [];
  for (const item of raw) {
    try {
      out.push(JSON.parse(item) as T);
    } catch {
      // ignore malformed JSON entry
    }
  }
  return out;
}

async function getRedisHashField<T>(key: string, field: string): Promise<T | null> {
  const raw = await redisCommand<string>(["HGET", key, field]);
  if (typeof raw !== "string" || !raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

async function setRedisHashField<T>(key: string, field: string, value: T): Promise<void> {
  await redisCommand(["HSET", key, field, JSON.stringify(value)]);
}

function roundUsd(val: number): number {
  return Math.round(val * 10000) / 10000;
}

export async function getMonetizationConfig(): Promise<MonetizationConfig> {
  if (isRedisConfigured()) {
    const raw = await redisCommand<string>(["GET", KEY_CONFIG]);
    if (typeof raw === "string" && raw) {
      try {
        const parsed = JSON.parse(raw) as Partial<MonetizationConfig>;
        return {
          creatorSharePct:
            typeof parsed.creatorSharePct === "number" &&
            Number.isFinite(parsed.creatorSharePct)
              ? Math.min(90, Math.max(10, parsed.creatorSharePct))
              : DEFAULT_CONFIG.creatorSharePct,
          sponsorEcpmUsd:
            typeof parsed.sponsorEcpmUsd === "number" &&
            Number.isFinite(parsed.sponsorEcpmUsd)
              ? Math.min(100, Math.max(0.5, parsed.sponsorEcpmUsd))
              : DEFAULT_CONFIG.sponsorEcpmUsd,
          minPayoutUsd:
            typeof parsed.minPayoutUsd === "number" &&
            Number.isFinite(parsed.minPayoutUsd)
              ? Math.min(500, Math.max(1, parsed.minPayoutUsd))
              : DEFAULT_CONFIG.minPayoutUsd,
        };
      } catch {
        // fall through
      }
    }
  }
  return memFallback.config || { ...DEFAULT_CONFIG };
}

export async function updateMonetizationConfig(
  patch: Partial<MonetizationConfig>
): Promise<MonetizationConfig> {
  const current = await getMonetizationConfig();
  const next: MonetizationConfig = {
    creatorSharePct:
      typeof patch.creatorSharePct === "number" &&
      Number.isFinite(patch.creatorSharePct)
        ? Math.min(90, Math.max(10, Math.round(patch.creatorSharePct)))
        : current.creatorSharePct,
    sponsorEcpmUsd:
      typeof patch.sponsorEcpmUsd === "number" &&
      Number.isFinite(patch.sponsorEcpmUsd)
        ? Math.min(100, Math.max(0.5, Number(patch.sponsorEcpmUsd.toFixed(2))))
        : current.sponsorEcpmUsd,
    minPayoutUsd:
      typeof patch.minPayoutUsd === "number" &&
      Number.isFinite(patch.minPayoutUsd)
        ? Math.min(500, Math.max(1, Math.round(patch.minPayoutUsd)))
        : current.minPayoutUsd,
  };
  memFallback.config = next;
  await redisCommand(["SET", KEY_CONFIG, JSON.stringify(next)]);
  return next;
}

const LEGACY_PLACEHOLDER_URLS = new Set(["/dashboard"]);
const LEGACY_PLACEHOLDER_TITLES = new Set([
  "Cloudflare Workers AI + MCP Hosting",
  "DevTools AdSense / EthicalAds Unit",
  "Lemon Squeezy / Polar Creator Payouts",
]);

function normalizeAdSlotForPublic(slot: AdSlot): AdSlot {
  const seedReplacement = SEED_DATABASE.adSlots.find((s) => s.id === slot.id);
  if (
    seedReplacement &&
    (LEGACY_PLACEHOLDER_URLS.has(slot.sponsorUrl) ||
      LEGACY_PLACEHOLDER_TITLES.has(slot.sponsorTitle))
  ) {
    return {
      ...seedReplacement,
      impressions: slot.impressions,
      clicks: slot.clicks,
    };
  }
  return slot;
}

export async function getPersistentAdSlots(): Promise<AdSlot[]> {
  const baseSlots = [...getAdSlots()].map(normalizeAdSlotForPublic);
  for (const seedSlot of SEED_DATABASE.adSlots) {
    if (!baseSlots.some((s) => s.id === seedSlot.id)) {
      baseSlots.push({ ...seedSlot });
    }
  }

  const remoteSlots = await getRedisHashAll<AdSlot>(KEY_ADSLOTS);
  const byId = new Map<string, AdSlot>(baseSlots.map((s) => [s.id, s]));
  for (const remote of remoteSlots) {
    if (remote && remote.id) {
      byId.set(remote.id, normalizeAdSlotForPublic(remote));
    }
  }
  return [...byId.values()];
}

export async function updatePersistentAdSlot(
  id: string,
  patch: Partial<
    Pick<
      AdSlot,
      | "mode"
      | "sponsorTitle"
      | "sponsorTagline"
      | "sponsorCta"
      | "sponsorUrl"
      | "sponsorBadge"
      | "monthlyPriceUsd"
      | "estimatedCpmUsd"
    >
  >
): Promise<AdSlot | null> {
  const slots = await getPersistentAdSlots();
  const target = slots.find((s) => s.id === id);
  if (!target) return null;

  // Enforce AdSense policy: install-step sponsor slot must stay direct sponsor
  const safePatch =
    target.placement === "install" && patch.mode === "adsense"
      ? { ...patch, mode: "sponsor" as const }
      : patch;

  updateAdSlot(id, safePatch);
  const updated: AdSlot = { ...target, ...safePatch };
  await setRedisHashField(KEY_ADSLOTS, id, updated);
  return updated;
}

export async function trackPersistentAdEvent(
  id: string,
  event: "impression" | "click"
): Promise<AdSlot | null> {
  trackAdEvent(id, event);
  const slots = await getPersistentAdSlots();
  const target = slots.find((s) => s.id === id);
  if (!target) return null;
  const updated: AdSlot = {
    ...target,
    impressions: event === "impression" ? target.impressions + 1 : target.impressions,
    clicks: event === "click" ? target.clicks + 1 : target.clicks,
  };
  await setRedisHashField(KEY_ADSLOTS, id, updated);
  return updated;
}

export async function saveCustomListingPersistent(listing: Listing): Promise<void> {
  memFallback.customListings.set(listing.slug, listing);
  await setRedisHashField(KEY_CUSTOM_LISTINGS, listing.slug, listing);
}

export async function getCustomListingBySlugPersistent(
  slug: string
): Promise<Listing | null> {
  const remote = await getRedisHashField<Listing>(KEY_CUSTOM_LISTINGS, slug);
  if (remote) return remote;
  return memFallback.customListings.get(slug) || null;
}

export async function listCustomListingsPersistent(): Promise<Listing[]> {
  const bySlug = new Map<string, Listing>(memFallback.customListings);
  const remote = await getRedisHashAll<Listing>(KEY_CUSTOM_LISTINGS);
  for (const item of remote) {
    if (item && item.slug) bySlug.set(item.slug, item);
  }
  return [...bySlug.values()];
}

export async function getClaimBySlug(slug: string): Promise<CreatorClaim | null> {
  const remote = await getRedisHashField<CreatorClaim>(KEY_CLAIMS, slug);
  if (remote) return remote;
  return memFallback.claims.get(slug) || null;
}

export async function listAllClaims(): Promise<CreatorClaim[]> {
  const bySlug = new Map<string, CreatorClaim>(memFallback.claims);
  const remote = await getRedisHashAll<CreatorClaim>(KEY_CLAIMS);
  for (const c of remote) {
    if (c && c.slug) bySlug.set(c.slug, c);
  }
  return [...bySlug.values()].sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
  );
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function checkGithubVerificationToken(
  githubUrl: string,
  expectedHandle: string
): Promise<boolean> {
  const parsed = parseGitHubSlug(githubUrl);
  if (!parsed) return false;
  const owner = parsed.owner.toLowerCase();
  const repo = parsed.repo;
  const cleanHandle = expectedHandle.trim().toLowerCase().replace(/^@/, "");
  if (!cleanHandle || !/^[a-z0-9_-]+$/i.test(cleanHandle)) return false;

  const tokenRe = new RegExp(
    `skilly-verify:${escapeRegExp(cleanHandle)}(?![a-z0-9_-])`,
    "i"
  );
  try {
    const repoRes = await fetch(
      `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`,
      {
        headers: { Accept: "application/vnd.github+json" },
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      }
    );
    if (repoRes.ok) {
      const repoJson = (await repoRes.json()) as { description?: string };
      if (tokenRe.test(repoJson.description || "")) {
        return true;
      }
    }
    const readmeRes = await fetch(
      `https://raw.githubusercontent.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/HEAD/README.md`,
      { cache: "no-store", signal: AbortSignal.timeout(5000) }
    );
    if (readmeRes.ok) {
      const readmeText = await readmeRes.text();
      if (tokenRe.test(readmeText)) {
        return true;
      }
    }
  } catch {
    // fallback to manual admin review
  }
  return false;
}

export async function registerSubmitClaim(input: {
  slug: string;
  listingName: string;
  ownerEmail: string;
  ownerHandle: string;
  githubUrl: string;
}): Promise<CreatorClaim> {
  const now = new Date().toISOString();
  const autoVerified = await checkGithubVerificationToken(
    input.githubUrl,
    input.ownerHandle || input.ownerEmail.split("@")[0]
  );
  const claim: CreatorClaim = {
    slug: input.slug,
    listingName: input.listingName,
    ownerEmail: input.ownerEmail.trim().toLowerCase(),
    ownerHandle: input.ownerHandle,
    githubUrl: input.githubUrl,
    status: autoVerified ? "verified" : "pending",
    verificationMethod: autoVerified ? "github_token" : "admin",
    createdAt: now,
    ...(autoVerified ? { verifiedAt: now } : {}),
  };
  memFallback.claims.set(claim.slug, claim);
  await setRedisHashField(KEY_CLAIMS, claim.slug, claim);
  return claim;
}

export async function requestExtensionClaim(input: {
  slug: string;
  ownerEmail: string;
  ownerHandle: string;
}): Promise<{ claim?: CreatorClaim; error?: string }> {
  const cleanSlug = input.slug.trim();
  if (!cleanSlug) return { error: "Extension slug is required." };

  const localResult = getListingBySlug(cleanSlug);
  const listing =
    localResult.listing || (await getCustomListingBySlugPersistent(cleanSlug));
  if (!listing) {
    return { error: `Extension "${cleanSlug}" was not found in the catalog.` };
  }

  const existing = await getClaimBySlug(cleanSlug);
  const cleanEmail = input.ownerEmail.trim().toLowerCase();
  if (existing && existing.status === "verified" && existing.ownerEmail !== cleanEmail) {
    return { error: "This extension is already verified by another creator account." };
  }
  if (existing && existing.status === "verified" && existing.ownerEmail === cleanEmail) {
    return { claim: existing };
  }

  const autoVerified = await checkGithubVerificationToken(
    listing.githubUrl,
    input.ownerHandle || cleanEmail.split("@")[0]
  );
  const now = new Date().toISOString();
  const claim: CreatorClaim = {
    slug: listing.slug,
    listingName: listing.name,
    ownerEmail: cleanEmail,
    ownerHandle: input.ownerHandle || listing.authorHandle,
    githubUrl: listing.githubUrl,
    status: autoVerified ? "verified" : "pending",
    verificationMethod: autoVerified ? "github_token" : "admin",
    createdAt: now,
    ...(autoVerified ? { verifiedAt: now } : {}),
  };

  memFallback.claims.set(claim.slug, claim);
  await setRedisHashField(KEY_CLAIMS, claim.slug, claim);
  return { claim };
}

export async function reviewExtensionClaim(
  slug: string,
  decision: "verified" | "rejected"
): Promise<CreatorClaim | null> {
  const existing = await getClaimBySlug(slug);
  if (!existing) return null;
  const updated: CreatorClaim = {
    ...existing,
    status: decision,
    verificationMethod: "admin",
    ...(decision === "verified" ? { verifiedAt: new Date().toISOString() } : {}),
  };
  memFallback.claims.set(updated.slug, updated);
  await setRedisHashField(KEY_CLAIMS, updated.slug, updated);
  return updated;
}

export async function getPayoutProfile(
  email: string
): Promise<CreatorPayoutProfile | null> {
  const clean = email.trim().toLowerCase();
  const remote = await getRedisHashField<CreatorPayoutProfile>(KEY_PROFILES, clean);
  if (remote) return remote;
  return memFallback.profiles.get(clean) || null;
}

export async function savePayoutProfile(input: {
  email: string;
  handle: string;
  payoutMethod: "upi" | "paypal";
  payoutDestination: string;
}): Promise<CreatorPayoutProfile> {
  const clean = input.email.trim().toLowerCase();
  const profile: CreatorPayoutProfile = {
    email: clean,
    handle: input.handle,
    payoutMethod: input.payoutMethod,
    payoutDestination: input.payoutDestination.trim(),
    updatedAt: new Date().toISOString(),
  };
  memFallback.profiles.set(clean, profile);
  await setRedisHashField(KEY_PROFILES, clean, profile);
  return profile;
}

export async function listLedgerEntries(): Promise<CreatorLedgerEntry[]> {
  const bySlug = new Map<string, CreatorLedgerEntry>(memFallback.ledger);
  const remote = await getRedisHashAll<CreatorLedgerEntry>(KEY_LEDGER);
  for (const row of remote) {
    if (row && row.slug) bySlug.set(row.slug, row);
  }
  return [...bySlug.values()].sort((a, b) => b.creatorShareUsd - a.creatorShareUsd);
}

/**
 * Credits a verified creator's 70/30 revenue-share ledger once per user+listing
 * per 24h when an authenticated install or download completes with a sponsor view.
 */
function canonicalizeEmailForDedup(rawEmail: string): string {
  const [localPart, domainPart] = rawEmail.trim().toLowerCase().split("@");
  if (!localPart || !domainPart) return "";
  const baseLocal = localPart.split("+")[0];
  const normalizedLocal =
    domainPart === "gmail.com" || domainPart === "googlemail.com"
      ? baseLocal.replace(/\./g, "")
      : baseLocal;
  return `${normalizedLocal}@${domainPart}`;
}

export async function recordQualifiedInstallCredit(input: {
  slug: string;
  listingName: string;
  actorEmail: string;
}): Promise<{ credited: boolean; entry?: CreatorLedgerEntry }> {
  const claim = await getClaimBySlug(input.slug);
  if (!claim || claim.status !== "verified") {
    return { credited: false };
  }

  const cleanActor = canonicalizeEmailForDedup(input.actorEmail);
  const cleanOwner = canonicalizeEmailForDedup(claim.ownerEmail);
  if (!cleanActor || cleanActor === cleanOwner) {
    return { credited: false };
  }

  // Only accrue USD share when a real paid external sponsor pool is active
  const activeSlots = await getPersistentAdSlots();
  const hasFundedPool = activeSlots.some(
    (s) => s.mode === "sponsor" && (s.monthlyPriceUsd || 0) > 0 && s.sponsorUrl !== "/dashboard"
  );
  if (!hasFundedPool) {
    return { credited: false };
  }

  const day = new Date().toISOString().slice(0, 10);
  const dedupKey = `skilly:monetization:dedup:${day}:${cleanActor}:${input.slug}`;

  if (isRedisConfigured()) {
    const acquired = await redisCommand<string>([
      "SET",
      dedupKey,
      "1",
      "EX",
      86400,
      "NX",
    ]);
    if (acquired !== "OK") {
      return { credited: false };
    }
  } else {
    if (memFallback.dedupKeys.has(dedupKey)) {
      return { credited: false };
    }
    if (memFallback.dedupKeys.size >= 10000) {
      for (const k of memFallback.dedupKeys) {
        if (!k.startsWith(`skilly:monetization:dedup:${day}:`)) {
          memFallback.dedupKeys.delete(k);
        }
      }
      if (memFallback.dedupKeys.size >= 10000) {
        memFallback.dedupKeys.clear();
      }
    }
    memFallback.dedupKeys.add(dedupKey);
  }

  return withKeyLock(`ledger:${input.slug}`, async () => {
    const config = await getMonetizationConfig();
    const existing =
      (await getRedisHashField<CreatorLedgerEntry>(KEY_LEDGER, input.slug)) ||
      memFallback.ledger.get(input.slug);

    const grossDelta = config.sponsorEcpmUsd / 1000;
    const creatorDelta = grossDelta * (config.creatorSharePct / 100);
    const platformDelta = grossDelta - creatorDelta;

    const updated: CreatorLedgerEntry = {
      slug: input.slug,
      listingName: input.listingName || claim.listingName,
      ownerEmail: claim.ownerEmail,
      qualifiedInstalls: (existing?.qualifiedInstalls || 0) + 1,
      sponsorViews: (existing?.sponsorViews || 0) + 1,
      grossPoolUsd: roundUsd((existing?.grossPoolUsd || 0) + grossDelta),
      creatorShareUsd: roundUsd((existing?.creatorShareUsd || 0) + creatorDelta),
      platformShareUsd: roundUsd((existing?.platformShareUsd || 0) + platformDelta),
      lastCreditedAt: new Date().toISOString(),
    };

    memFallback.ledger.set(input.slug, updated);
    await setRedisHashField(KEY_LEDGER, input.slug, updated);
    return { credited: true, entry: updated };
  });
}

export async function listPayoutRequests(): Promise<CreatorPayoutRequest[]> {
  const byId = new Map<string, CreatorPayoutRequest>(memFallback.payouts);
  const remote = await getRedisHashAll<CreatorPayoutRequest>(KEY_PAYOUTS);
  for (const p of remote) {
    if (p && p.id) byId.set(p.id, p);
  }
  return [...byId.values()].sort(
    (a, b) => Date.parse(b.requestedAt) - Date.parse(a.requestedAt)
  );
}

export async function requestCreatorPayout(input: {
  email: string;
  handle: string;
}): Promise<{ payout?: CreatorPayoutRequest; error?: string }> {
  const cleanEmail = input.email.trim().toLowerCase();
  return withKeyLock(`payout:${cleanEmail}`, async () => {
    const redisLockKey = `skilly:monetization:lock:payout:${cleanEmail}`;
    if (isRedisConfigured()) {
      const acquired = await redisCommand<string>([
        "SET",
        redisLockKey,
        "1",
        "EX",
        10,
        "NX",
      ]);
      if (acquired !== "OK") {
        return {
          error: "A payout request is already being processed. Please wait a moment.",
        };
      }
    }

    try {
      const config = await getMonetizationConfig();
      const profile = await getPayoutProfile(cleanEmail);
      if (!profile || !profile.payoutDestination) {
        return {
          error: "Please save your UPI ID or PayPal email before requesting a payout.",
        };
      }

      const allLedger = await listLedgerEntries();
      const totalEarned = allLedger
        .filter((l) => l.ownerEmail === cleanEmail)
        .reduce((sum, l) => sum + l.creatorShareUsd, 0);

      const existingPayouts = await listPayoutRequests();
      const committed = existingPayouts
        .filter((p) => p.ownerEmail === cleanEmail)
        .reduce((sum, p) => sum + p.amountUsd, 0);

      const available = roundUsd(Math.max(0, totalEarned - committed));
      if (available < config.minPayoutUsd) {
        return {
          error: `Minimum payout is $${config.minPayoutUsd.toFixed(2)}. Your available creator balance is $${available.toFixed(4)}.`,
        };
      }

      const reqRecord: CreatorPayoutRequest = {
        id: `pay-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        ownerEmail: cleanEmail,
        ownerHandle: input.handle,
        amountUsd: roundUsd(available),
        payoutMethod: profile.payoutMethod,
        payoutDestination: profile.payoutDestination,
        status: "pending",
        requestedAt: new Date().toISOString(),
      };

      memFallback.payouts.set(reqRecord.id, reqRecord);
      await setRedisHashField(KEY_PAYOUTS, reqRecord.id, reqRecord);
      return { payout: reqRecord };
    } finally {
      if (isRedisConfigured()) {
        await redisCommand(["DEL", redisLockKey]);
      }
    }
  });
}

export async function markPayoutPaid(id: string): Promise<CreatorPayoutRequest | null> {
  const existing =
    (await getRedisHashField<CreatorPayoutRequest>(KEY_PAYOUTS, id)) ||
    memFallback.payouts.get(id);
  if (!existing) return null;
  if (existing.status === "paid") return existing;
  const updated: CreatorPayoutRequest = {
    ...existing,
    status: "paid",
    paidAt: new Date().toISOString(),
  };
  memFallback.payouts.set(id, updated);
  await setRedisHashField(KEY_PAYOUTS, id, updated);
  return updated;
}
