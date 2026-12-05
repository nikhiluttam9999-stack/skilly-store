export type ItemType = "skill" | "plugin" | "mcp" | "artifact";

export type AgentTarget =
  | "Antigravity"
  | "Claude Code"
  | "Cursor"
  | "Gemini CLI"
  | "Codex"
  | "Windsurf";

export type PricingModel = "free" | "paid" | "freemium";

export interface SecurityFlag {
  severity: "info" | "warn" | "high";
  rule: string;
  detail: string;
}

export interface Listing {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  itemType: ItemType;
  category: string;
  tags: string[];
  authorName: string;
  authorHandle: string;
  githubUrl: string;
  githubStars: number;
  license: string;
  compatibleAgents: AgentTarget[];
  pricingModel: PricingModel;
  priceUsd: number;
  trustScore: number;
  trustGrade: "A+" | "A" | "B" | "C";
  securityFlags: SecurityFlag[];
  installCount: number;
  ratingAvg: number;
  ratingCount: number;
  isFeatured: boolean;
  isVerified: boolean;
  readmeMarkdown: string;
  installCommands: Record<string, string>;
  createdAt: string;
  updatedAt: string;
}

export type ListingSummary = Omit<
  Listing,
  "readmeMarkdown" | "securityFlags" | "installCommands"
>;

export interface Review {
  id: string;
  listingId: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface AdSlot {
  id: string;
  name: string;
  placement: "feed" | "sidebar" | "detail" | "install";
  mode: "adsense" | "sponsor";
  sponsorTitle: string;
  sponsorTagline: string;
  sponsorCta: string;
  sponsorUrl: string;
  sponsorBadge: string;
  impressions: number;
  clicks: number;
  monthlyPriceUsd: number;
  estimatedCpmUsd: number;
}

export interface MonetizationConfig {
  creatorSharePct: number;
  sponsorEcpmUsd: number;
  minPayoutUsd: number;
}

export interface CreatorClaim {
  slug: string;
  listingName: string;
  ownerEmail: string;
  ownerHandle: string;
  githubUrl: string;
  status: "verified" | "pending" | "rejected";
  verificationMethod: "submit" | "github_token" | "admin";
  createdAt: string;
  verifiedAt?: string;
}

export interface CreatorPayoutProfile {
  email: string;
  handle: string;
  payoutMethod: "upi" | "paypal";
  payoutDestination: string;
  updatedAt: string;
}

export interface CreatorLedgerEntry {
  slug: string;
  listingName: string;
  ownerEmail: string;
  qualifiedInstalls: number;
  sponsorViews: number;
  grossPoolUsd: number;
  creatorShareUsd: number;
  platformShareUsd: number;
  lastCreditedAt: string;
}

export interface CreatorPayoutRequest {
  id: string;
  ownerEmail: string;
  ownerHandle: string;
  amountUsd: number;
  payoutMethod: "upi" | "paypal";
  payoutDestination: string;
  status: "pending" | "paid";
  requestedAt: string;
  paidAt?: string;
}

export interface OrderRecord {
  id: string;
  listingId: string;
  listingName: string;
  buyerEmail: string;
  amountUsd: number;
  platformFeeUsd: number;
  creatorPayoutUsd: number;
  createdAt: string;
}

export type TrafficEventType =
  | "page_view"
  | "item_view"
  | "install"
  | "download"
  | "search";

export type DeviceType = "desktop" | "mobile" | "tablet";

export interface TrafficEvent {
  id: string;
  eventType: TrafficEventType;
  path: string;
  slug?: string;
  query?: string;
  sessionId: string;
  referrer: string;
  deviceType: DeviceType;
  browser: string;
  timestamp: string;
}

export interface TrafficDailyBucket {
  date: string;
  pageViews: number;
  uniqueVisitors: number;
  installs: number;
  downloads: number;
}

export interface TrafficAnalyticsSummary {
  totalPageViews: number;
  uniqueVisitors: number;
  totalSearches: number;
  totalDownloads: number;
  conversionRatePct: number;
  topPages: Array<{ path: string; views: number }>;
  topItems: Array<{
    slug: string;
    name: string;
    views: number;
    installs: number;
    downloads: number;
    conversionPct: number;
  }>;
  topSearches: Array<{ query: string; count: number }>;
  deviceBreakdown: Record<DeviceType, number>;
  referrerBreakdown: Array<{ referrer: string; count: number }>;
  dailyTrend: TrafficDailyBucket[];
  recentEvents: TrafficEvent[];
}

export interface SyncMeta {
  lastSyncedAt: string | null;
  lastSyncAdded: number;
  lastSyncScanned: number;
  lastSyncSource: string;
}

export interface StoreDatabase {
  listings: Listing[];
  reviews: Review[];
  adSlots: AdSlot[];
  orders: OrderRecord[];
  trafficEvents: TrafficEvent[];
  users: UserRecord[];
  syncMeta?: SyncMeta;
}

export type UserRole = "user" | "creator" | "admin";

export interface UserRecord {
  id: string;
  name: string;
  handle: string;
  email: string;
  passwordHash: string;
  hasPassword?: boolean;
  role: UserRole;
  emailVerified?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export type PublicUser = Omit<UserRecord, "passwordHash">;
