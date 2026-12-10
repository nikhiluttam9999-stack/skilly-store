import fs from "fs";
import os from "os";
import path from "path";
import { SEED_DATABASE } from "./seed";
import {
  AdSlot,
  DeviceType,
  Listing,
  ListingSummary,
  OrderRecord,
  PublicUser,
  Review,
  StoreDatabase,
  SyncMeta,
  TrafficAnalyticsSummary,
  TrafficEvent,
  TrafficEventType,
  UserRecord,
  UserRole,
} from "./types";

const LOCAL_DATA_DIR = path.join(process.cwd(), "data");
const LOCAL_DB_PATH = path.join(LOCAL_DATA_DIR, "store-db.json");
const TMP_DB_PATH = path.join(os.tmpdir(), "skilly-store-db.json");

function getWritableDbPath(): string {
  try {
    if (!fs.existsSync(LOCAL_DATA_DIR)) {
      fs.mkdirSync(LOCAL_DATA_DIR, { recursive: true });
    }
    fs.accessSync(LOCAL_DATA_DIR, fs.constants.W_OK);
    return LOCAL_DB_PATH;
  } catch {
    return TMP_DB_PATH;
  }
}

function normalizeDb(parsed: Partial<StoreDatabase>): StoreDatabase {
  return {
    listings: Array.isArray(parsed.listings) ? parsed.listings : structuredClone(SEED_DATABASE.listings),
    reviews: Array.isArray(parsed.reviews) ? parsed.reviews : structuredClone(SEED_DATABASE.reviews),
    adSlots: Array.isArray(parsed.adSlots) ? parsed.adSlots : structuredClone(SEED_DATABASE.adSlots),
    orders: Array.isArray(parsed.orders) ? parsed.orders : structuredClone(SEED_DATABASE.orders),
    trafficEvents: Array.isArray(parsed.trafficEvents)
      ? parsed.trafficEvents
      : structuredClone(SEED_DATABASE.trafficEvents),
    users: Array.isArray(parsed.users) ? parsed.users : [],
    syncMeta: parsed.syncMeta || {
      lastSyncedAt: null,
      lastSyncAdded: 0,
      lastSyncScanned: 0,
      lastSyncSource: "initial-harvest",
    },
  };
}

let cachedDbPath: string | null = null;
let cachedDbMtimeMs = -1;
let cachedDbData: StoreDatabase | null = null;

function ensureDb(): StoreDatabase {
  const dbPath = getWritableDbPath();
  if (!fs.existsSync(dbPath)) {
    // If running in tmp fallback but bundled local seed exists, copy from it first
    if (dbPath === TMP_DB_PATH && fs.existsSync(LOCAL_DB_PATH)) {
      try {
        const bundled = JSON.parse(fs.readFileSync(LOCAL_DB_PATH, "utf-8"));
        const normalized = normalizeDb(bundled);
        fs.writeFileSync(dbPath, JSON.stringify(normalized, null, 2), "utf-8");
        cachedDbPath = dbPath;
        cachedDbMtimeMs = fs.statSync(dbPath).mtimeMs;
        cachedDbData = normalized;
        return normalized;
      } catch {
        // fall through to seed
      }
    }
    const seeded = structuredClone(SEED_DATABASE);
    fs.writeFileSync(dbPath, JSON.stringify(seeded, null, 2), "utf-8");
    cachedDbPath = dbPath;
    cachedDbMtimeMs = fs.statSync(dbPath).mtimeMs;
    cachedDbData = seeded;
    return seeded;
  }
  try {
    const stat = fs.statSync(dbPath);
    if (cachedDbData && cachedDbPath === dbPath && cachedDbMtimeMs === stat.mtimeMs) {
      return cachedDbData;
    }
    const raw = fs.readFileSync(dbPath, "utf-8");
    const parsed = normalizeDb(JSON.parse(raw) as Partial<StoreDatabase>);
    cachedDbPath = dbPath;
    cachedDbMtimeMs = stat.mtimeMs;
    cachedDbData = parsed;
    return parsed;
  } catch {
    const seeded = structuredClone(SEED_DATABASE);
    fs.writeFileSync(dbPath, JSON.stringify(seeded, null, 2), "utf-8");
    cachedDbPath = dbPath;
    cachedDbMtimeMs = fs.statSync(dbPath).mtimeMs;
    cachedDbData = seeded;
    return seeded;
  }
}

function saveDb(db: StoreDatabase): void {
  const dbPath = getWritableDbPath();
  const dir = path.dirname(dbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  const tmpPath = `${dbPath}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 6)}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), "utf-8");
  fs.renameSync(tmpPath, dbPath);
  cachedDbPath = dbPath;
  cachedDbMtimeMs = fs.statSync(dbPath).mtimeMs;
  cachedDbData = db;
}

export function getAllListings(): Listing[] {
  return ensureDb().listings;
}

export function getCatalogStats(): {
  total: number;
  skills: number;
  mcps: number;
  plugins: number;
  artifacts: number;
  categories: number;
  lastSyncedAt: string | null;
} {
  const db = ensureDb();
  let skills = 0;
  let mcps = 0;
  let plugins = 0;
  let artifacts = 0;
  const cats = new Set<string>();

  for (const item of db.listings) {
    if (item.category) cats.add(item.category);
    if (item.itemType === "skill") skills += 1;
    else if (item.itemType === "mcp") mcps += 1;
    else if (item.itemType === "plugin") plugins += 1;
    else if (item.itemType === "artifact") artifacts += 1;
  }

  return {
    total: db.listings.length,
    skills,
    mcps,
    plugins,
    artifacts,
    categories: cats.size,
    lastSyncedAt: db.syncMeta?.lastSyncedAt || null,
  };
}

export function getListingSummaries(): ListingSummary[] {
  return ensureDb().listings.map(
    ({ readmeMarkdown: _r, securityFlags: _s, installCommands: _i, ...summary }) => {
      void _r;
      void _s;
      void _i;
      return summary;
    }
  );
}

export function getListingBySlug(slug: string): {
  listing: Listing | null;
  reviews: Review[];
} {
  const db = ensureDb();
  const listing = db.listings.find((l) => l.slug === slug) || null;
  const reviews = listing
    ? db.reviews.filter((r) => r.listingId === listing.id)
    : [];
  return { listing, reviews };
}

export function getSuggestedListings(
  target: Listing,
  limit = 6
): ListingSummary[] {
  const summaries = getListingSummaries().filter((l) => l.slug !== target.slug);
  const targetTags = new Set(target.tags.map((t) => t.toLowerCase()));

  const scored = summaries.map((item) => {
    let score = 0;
    if (item.category === target.category) score += 10_000_000;
    if (item.itemType === target.itemType) score += 100_000;
    for (const tag of item.tags) {
      if (targetTags.has(tag.toLowerCase())) score += 10_000;
    }
    if (item.isVerified) score += 1_000;
    score += Math.min(500, Math.floor(item.githubStars / 100)) + Math.min(400, item.installCount);
    return { item, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.item);
}

export function createListing(
  input: Omit<
    Listing,
    "id" | "installCount" | "ratingAvg" | "ratingCount" | "createdAt" | "updatedAt"
  >
): Listing {
  const db = ensureDb();
  let slug = input.slug || "custom-extension";
  if (db.listings.some((l) => l.slug === slug)) {
    slug = `${slug}-${Date.now().toString().slice(-4)}`;
  }

  const now = new Date().toISOString();
  const created: Listing = {
    ...input,
    slug,
    id: `lst-${Date.now()}`,
    installCount: 1,
    ratingAvg: 5.0,
    ratingCount: 0,
    createdAt: now,
    updatedAt: now,
  };
  db.listings.unshift(created);
  saveDb(db);
  return created;
}

export function updateListingFlags(
  idOrSlug: string,
  patch: Partial<Pick<Listing, "isFeatured" | "isVerified">>
): Listing | null {
  const db = ensureDb();
  const target = db.listings.find((l) => l.id === idOrSlug || l.slug === idOrSlug);
  if (!target) return null;
  Object.assign(target, patch, { updatedAt: new Date().toISOString() });
  saveDb(db);
  return target;
}

export function deleteListing(idOrSlug: string): boolean {
  const db = ensureDb();
  const target = db.listings.find((l) => l.id === idOrSlug || l.slug === idOrSlug);
  if (!target) return false;
  db.listings = db.listings.filter((l) => l.id !== target.id);
  db.reviews = db.reviews.filter((r) => r.listingId !== target.id);
  saveDb(db);
  return true;
}

export function incrementInstallCount(slug: string): Listing | null {
  const db = ensureDb();
  const target = db.listings.find((l) => l.slug === slug);
  if (!target) return null;
  target.installCount += 1;
  saveDb(db);
  return target;
}

export function addReview(
  slug: string,
  authorName: string,
  rating: number,
  comment: string
): { review: Review; listing: Listing } | null {
  const db = ensureDb();
  const target = db.listings.find((l) => l.slug === slug);
  if (!target) return null;

  const cleanRating = Math.max(1, Math.min(5, Math.round(rating)));
  const review: Review = {
    id: `rev-${Date.now()}`,
    listingId: target.id,
    authorName: authorName.trim() || "Anonymous Dev",
    rating: cleanRating,
    comment: comment.trim(),
    createdAt: new Date().toISOString(),
  };

  db.reviews.unshift(review);
  const allForListing = db.reviews.filter((r) => r.listingId === target.id);
  const sum = allForListing.reduce((acc, r) => acc + r.rating, 0);
  target.ratingCount = allForListing.length;
  target.ratingAvg = Number((sum / allForListing.length).toFixed(1));
  saveDb(db);

  return { review, listing: target };
}

export function recordPurchase(
  slug: string,
  buyerEmail: string
): { order: OrderRecord; listing: Listing } | null {
  const db = ensureDb();
  const target = db.listings.find((l) => l.slug === slug);
  if (!target) return null;

  const amountUsd = Math.max(1, target.priceUsd || 9);
  const platformFeeUsd = Number((amountUsd * 0.15).toFixed(2));
  const creatorPayoutUsd = Number((amountUsd - platformFeeUsd).toFixed(2));

  const order: OrderRecord = {
    id: `ord-${Date.now()}`,
    listingId: target.id,
    listingName: target.name,
    buyerEmail: buyerEmail.trim() || "buyer@example.com",
    amountUsd,
    platformFeeUsd,
    creatorPayoutUsd,
    createdAt: new Date().toISOString(),
  };

  target.installCount += 1;
  db.orders.unshift(order);
  saveDb(db);
  return { order, listing: target };
}

export function getAdSlots(): AdSlot[] {
  return ensureDb().adSlots;
}

export function updateAdSlot(
  id: string,
  patch: Partial<
    Pick<
      AdSlot,
      "mode" | "sponsorTitle" | "sponsorTagline" | "sponsorUrl" | "monthlyPriceUsd"
    >
  >
): AdSlot | null {
  const db = ensureDb();
  const slot = db.adSlots.find((s) => s.id === id);
  if (!slot) return null;
  Object.assign(slot, patch);
  saveDb(db);
  return slot;
}

export function trackAdEvent(id: string, event: "impression" | "click"): AdSlot | null {
  const db = ensureDb();
  const slot = db.adSlots.find((s) => s.id === id);
  if (!slot) return null;
  if (event === "impression") slot.impressions += 1;
  else slot.clicks += 1;
  saveDb(db);
  return slot;
}

export function recordTrafficEvent(input: {
  eventType: TrafficEventType;
  path: string;
  slug?: string;
  query?: string;
  sessionId?: string;
  referrer?: string;
  deviceType?: DeviceType;
  browser?: string;
}): TrafficEvent {
  const db = ensureDb();
  const evt: TrafficEvent = {
    id: `trf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    eventType: input.eventType,
    path: input.path || "/",
    ...(input.slug ? { slug: input.slug } : {}),
    ...(input.query ? { query: input.query.slice(0, 80) } : {}),
    sessionId: input.sessionId || "anon",
    referrer: input.referrer || "Direct",
    deviceType: input.deviceType || "desktop",
    browser: input.browser || "Unknown",
    timestamp: new Date().toISOString(),
  };

  db.trafficEvents.unshift(evt);
  if (db.trafficEvents.length > 5000) {
    db.trafficEvents = db.trafficEvents.slice(0, 5000);
  }
  saveDb(db);
  return evt;
}

export function getTrafficEvents(): TrafficEvent[] {
  return ensureDb().trafficEvents;
}

export function computeTrafficAnalytics(
  events: TrafficEvent[],
  listings: Listing[]
): TrafficAnalyticsSummary {
  const pageViews = events.filter(
    (e) => e.eventType === "page_view" || e.eventType === "item_view"
  );
  const uniqueSessions = new Set(events.map((e) => e.sessionId));
  const installs = events.filter((e) => e.eventType === "install");
  const downloads = events.filter((e) => e.eventType === "download");
  const searches = events.filter((e) => e.eventType === "search" && e.query);

  const pageMap = new Map<string, number>();
  for (const e of pageViews) {
    pageMap.set(e.path, (pageMap.get(e.path) || 0) + 1);
  }
  const topPages = [...pageMap.entries()]
    .map(([p, views]) => ({ path: p, views }))
    .sort((a, b) => b.views - a.views)
    .slice(0, 6);

  const itemStats = new Map<
    string,
    { views: number; installs: number; downloads: number }
  >();
  for (const e of events) {
    if (!e.slug) continue;
    const cur = itemStats.get(e.slug) || { views: 0, installs: 0, downloads: 0 };
    if (e.eventType === "item_view" || e.eventType === "page_view") cur.views += 1;
    if (e.eventType === "install") cur.installs += 1;
    if (e.eventType === "download") cur.downloads += 1;
    itemStats.set(e.slug, cur);
  }

  const listingNameBySlug = new Map(listings.map((l) => [l.slug, l.name]));
  const topItems = [...itemStats.entries()]
    .map(([slug, st]) => ({
      slug,
      name: listingNameBySlug.get(slug) || slug,
      views: st.views,
      installs: st.installs,
      downloads: st.downloads,
      conversionPct:
        st.views > 0 ? Number(((st.installs / st.views) * 100).toFixed(1)) : 0,
    }))
    .sort((a, b) => b.views - a.views || b.installs - a.installs)
    .slice(0, 8);

  const searchMap = new Map<string, number>();
  for (const e of searches) {
    const q = (e.query || "").trim().toLowerCase();
    if (!q) continue;
    searchMap.set(q, (searchMap.get(q) || 0) + 1);
  }
  const topSearches = [...searchMap.entries()]
    .map(([query, count]) => ({ query, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const deviceBreakdown: Record<DeviceType, number> = {
    desktop: 0,
    mobile: 0,
    tablet: 0,
  };
  const refMap = new Map<string, number>();
  for (const e of pageViews) {
    deviceBreakdown[e.deviceType] = (deviceBreakdown[e.deviceType] || 0) + 1;
    refMap.set(e.referrer || "Direct", (refMap.get(e.referrer || "Direct") || 0) + 1);
  }

  const referrerBreakdown = [...refMap.entries()]
    .map(([referrer, count]) => ({ referrer, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  // Daily trend (last 7 active days)
  const dayMap = new Map<
    string,
    {
      pageViews: number;
      sessions: Set<string>;
      installs: number;
      downloads: number;
    }
  >();
  for (const e of events) {
    const date = e.timestamp.slice(0, 10);
    const cur = dayMap.get(date) || {
      pageViews: 0,
      sessions: new Set<string>(),
      installs: 0,
      downloads: 0,
    };
    cur.sessions.add(e.sessionId);
    if (e.eventType === "page_view" || e.eventType === "item_view") cur.pageViews += 1;
    if (e.eventType === "install") cur.installs += 1;
    if (e.eventType === "download") cur.downloads += 1;
    dayMap.set(date, cur);
  }

  const dailyTrend = [...dayMap.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-7)
    .map(([date, d]) => ({
      date,
      pageViews: d.pageViews,
      uniqueVisitors: d.sessions.size,
      installs: d.installs,
      downloads: d.downloads,
    }));

  const conversionRatePct =
    pageViews.length > 0
      ? Number((((installs.length + downloads.length) / pageViews.length) * 100).toFixed(1))
      : 0;

  return {
    totalPageViews: pageViews.length,
    uniqueVisitors: uniqueSessions.size,
    totalSearches: searches.length,
    totalDownloads: installs.length + downloads.length,
    conversionRatePct,
    topPages,
    topItems,
    topSearches,
    deviceBreakdown,
    referrerBreakdown,
    dailyTrend,
    recentEvents: events.slice(0, 15),
  };
}

export function getDashboardSnapshot() {
  const db = ensureDb();
  const totalInstalls = db.listings.reduce((s, l) => s + l.installCount, 0);
  const grossOrdersUsd = db.orders.reduce((s, o) => s + o.amountUsd, 0);
  const platformFeesUsd = db.orders.reduce((s, o) => s + o.platformFeeUsd, 0);
  const creatorPayoutsUsd = db.orders.reduce((s, o) => s + o.creatorPayoutUsd, 0);
  const sponsorMonthlyUsd = db.adSlots
    .filter((s) => s.mode === "sponsor")
    .reduce((s, a) => s + a.monthlyPriceUsd, 0);
  const estimatedAdsenseUsd = db.adSlots
    .filter((s) => s.mode === "adsense")
    .reduce((s, a) => s + (a.impressions / 1000) * a.estimatedCpmUsd, 0);

  const traffic = computeTrafficAnalytics(db.trafficEvents, db.listings);

  return {
    listings: db.listings.slice(0, 60).map((l) => ({
      ...l,
      readmeMarkdown: "",
    })),
    adSlots: db.adSlots,
    orders: db.orders,
    traffic,
    syncMeta: db.syncMeta || {
      lastSyncedAt: null,
      lastSyncAdded: 0,
      lastSyncScanned: 0,
      lastSyncSource: "initial-harvest",
    },
    metrics: {
      totalListings: db.listings.length,
      totalInstalls,
      grossOrdersUsd: Number(grossOrdersUsd.toFixed(2)),
      platformFeesUsd: Number(platformFeesUsd.toFixed(2)),
      creatorPayoutsUsd: Number(creatorPayoutsUsd.toFixed(2)),
      sponsorMonthlyUsd: Number(sponsorMonthlyUsd.toFixed(2)),
      estimatedAdsenseUsd: Number(estimatedAdsenseUsd.toFixed(2)),
    },
  };
}

export function toPublicUser(user: UserRecord): PublicUser {
  const { passwordHash: _ignored, ...rest } = user;
  void _ignored;
  return rest;
}

export function listLocalUsers(): UserRecord[] {
  return ensureDb().users;
}

export function hasAnyAdmin(): boolean {
  return ensureDb().users.some((u) => u.role === "admin");
}

export function findUserByEmail(email: string): UserRecord | null {
  const clean = email.trim().toLowerCase();
  return ensureDb().users.find((u) => u.email.toLowerCase() === clean) || null;
}

export function upsertUser(input: UserRecord): UserRecord {
  const db = ensureDb();
  const clean = input.email.trim().toLowerCase();
  const now = new Date().toISOString();
  const normalized: UserRecord = {
    ...input,
    email: clean,
    updatedAt: input.updatedAt || now,
  };
  const idx = db.users.findIndex((u) => u.email.toLowerCase() === clean);
  if (idx >= 0) {
    db.users[idx] = normalized;
  } else {
    db.users.push(normalized);
  }
  saveDb(db);
  return normalized;
}

export function createUser(input: {
  name: string;
  handle: string;
  email: string;
  passwordHash: string;
  hasPassword?: boolean;
  role: UserRole;
  emailVerified?: boolean;
}): PublicUser {
  const now = new Date().toISOString();
  const record = upsertUser({
    id: `usr-${Date.now()}`,
    name: input.name,
    handle: input.handle,
    email: input.email.toLowerCase(),
    passwordHash: input.passwordHash,
    hasPassword: input.hasPassword !== false,
    role: input.role,
    emailVerified: Boolean(input.emailVerified),
    createdAt: now,
    updatedAt: now,
  });
  return toPublicUser(record);
}

export function mergeSyncedListings(
  incoming: Listing[],
  meta: SyncMeta
): { addedCount: number; totalCount: number; syncMeta: SyncMeta } {
  const db = ensureDb();
  const seenKeys = new Set<string>();
  const seenSlugs = new Set<string>();

  for (const item of db.listings) {
    const m = (item.githubUrl || "").match(/github\.com\/([^/]+\/[^/]+(?:\/(?:blob|tree)\/[^/]+\/.+)?)/i);
    if (m) seenKeys.add(m[1].toLowerCase());
    seenSlugs.add(item.slug);
  }

  const actuallyNew: Listing[] = [];
  for (const cand of incoming) {
    const m = (cand.githubUrl || "").match(/github\.com\/([^/]+\/[^/]+(?:\/(?:blob|tree)\/[^/]+\/.+)?)/i);
    const key = m ? m[1].toLowerCase() : cand.slug.toLowerCase();
    if (seenKeys.has(key)) continue;

    let slug = cand.slug;
    if (seenSlugs.has(slug)) {
      slug = `${slug}-${Date.now().toString().slice(-4)}`;
    }
    seenKeys.add(key);
    seenSlugs.add(slug);
    actuallyNew.push({ ...cand, slug });
  }

  if (actuallyNew.length > 0) {
    // Keep flagship featured items first, prepend newly discovered items right after
    const featured = db.listings.filter((l) => l.isFeatured);
    const rest = db.listings.filter((l) => !l.isFeatured);
    db.listings = [...featured, ...actuallyNew, ...rest];
  }

  db.syncMeta = {
    ...meta,
    lastSyncAdded: actuallyNew.length,
  };
  saveDb(db);

  return {
    addedCount: actuallyNew.length,
    totalCount: db.listings.length,
    syncMeta: db.syncMeta,
  };
}
