-- Production Postgres / Supabase Schema for Skilly Store
-- Note: Local MVP uses data/store-db.json via src/lib/db.ts for zero-config execution.

CREATE TABLE creators (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  github_username TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL,
  avatar_url TEXT,
  verified BOOLEAN DEFAULT FALSE,
  stripe_connect_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE listings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  tagline TEXT NOT NULL,
  description TEXT NOT NULL,
  item_type TEXT NOT NULL CHECK (item_type IN ('skill', 'plugin', 'mcp', 'artifact')),
  category TEXT NOT NULL,
  creator_id UUID REFERENCES creators(id),
  github_url TEXT NOT NULL,
  github_stars INT DEFAULT 0,
  license TEXT DEFAULT 'MIT',
  compatible_agents TEXT[] NOT NULL DEFAULT '{}',
  pricing_model TEXT NOT NULL CHECK (pricing_model IN ('free', 'paid', 'freemium')),
  price_cents INT DEFAULT 0,
  trust_score INT DEFAULT 90,
  trust_grade TEXT DEFAULT 'A',
  security_flags JSONB DEFAULT '[]'::jsonb,
  install_count INT DEFAULT 0,
  rating_avg NUMERIC(3,2) DEFAULT 0,
  rating_count INT DEFAULT 0,
  is_featured BOOLEAN DEFAULT FALSE,
  is_verified BOOLEAN DEFAULT FALSE,
  readme_markdown TEXT,
  skill_frontmatter JSONB,
  install_commands JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id UUID REFERENCES listings(id) ON DELETE CASCADE,
  author_name TEXT NOT NULL,
  rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE ad_slots (
  id TEXT PRIMARY KEY,
  slot_name TEXT NOT NULL,
  placement TEXT NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('adsense', 'sponsor')),
  sponsor_title TEXT,
  sponsor_tagline TEXT,
  sponsor_url TEXT,
  sponsor_badge TEXT,
  impressions INT DEFAULT 0,
  clicks INT DEFAULT 0,
  cpm_cents INT DEFAULT 1200
);

CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id UUID REFERENCES listings(id),
  buyer_email TEXT,
  amount_cents INT NOT NULL,
  platform_fee_cents INT NOT NULL,
  creator_payout_cents INT NOT NULL,
  status TEXT NOT NULL DEFAULT 'completed',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE traffic_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type TEXT NOT NULL CHECK (event_type IN ('page_view', 'item_view', 'install', 'download', 'search')),
  path TEXT NOT NULL,
  slug TEXT,
  query TEXT,
  session_id TEXT NOT NULL,
  referrer TEXT DEFAULT 'Direct',
  device_type TEXT DEFAULT 'desktop',
  browser TEXT DEFAULT 'Unknown',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_traffic_events_created_at ON traffic_events(created_at DESC);
CREATE INDEX idx_traffic_events_slug ON traffic_events(slug);

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  handle TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('user', 'creator', 'admin')) DEFAULT 'user',
  created_at TIMESTAMPTZ DEFAULT NOW()
);
