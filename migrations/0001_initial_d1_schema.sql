-- Subcultures Shop V2 — Cloudflare D1-compatible Relational Schema
-- Mirrors the application's persistent data model for direct D1 deployment.

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  family TEXT NOT NULL, -- 'style_bundle' | 'outfit_bundle' | 'accessory_bundle' | 'themed_bundle'
  aesthetic TEXT, -- 'y2k' | 'alternative' | 'fairy' | NULL (extensible)
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  availability TEXT NOT NULL DEFAULT 'active', -- 'active' | 'coming_soon'
  display_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS product_options (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products(id),
  label TEXT NOT NULL,
  price_cents INTEGER NOT NULL,
  clothing_count INTEGER NOT NULL DEFAULT 0,
  accessory_count INTEGER NOT NULL DEFAULT 0,
  outfit_count INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  order_number TEXT UNIQUE NOT NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  shipping_name TEXT NOT NULL,
  shipping_line1 TEXT NOT NULL,
  shipping_line2 TEXT,
  shipping_city TEXT NOT NULL,
  shipping_state TEXT NOT NULL,
  shipping_postal_code TEXT NOT NULL,
  shipping_country TEXT NOT NULL DEFAULT 'US',
  marketing_opt_in INTEGER NOT NULL DEFAULT 0,
  product_snapshot_json TEXT NOT NULL,
  option_snapshot_json TEXT NOT NULL,
  primary_aesthetic TEXT NOT NULL,
  style_blend_json TEXT NOT NULL DEFAULT '[]',
  outfit_count INTEGER NOT NULL DEFAULT 0,
  price_cents INTEGER NOT NULL,
  payment_status TEXT NOT NULL DEFAULT 'paid',
  stripe_session_id TEXT UNIQUE,
  questionnaire_token_hash TEXT NOT NULL,
  part1_status TEXT NOT NULL DEFAULT 'not_started',
  part1_submitted_at TEXT,
  part2_status TEXT NOT NULL DEFAULT 'not_started',
  part2_last_saved_at TEXT,
  part2_submitted_at TEXT,
  late_submission INTEGER NOT NULL DEFAULT 0,
  fulfillment_stage TEXT NOT NULL DEFAULT 'awaiting_questionnaire',
  paid_at TEXT NOT NULL,
  fulfillment_due_at TEXT NOT NULL,
  fulfilled_at TEXT,
  tracking_carrier TEXT,
  tracking_number TEXT,
  archived_at TEXT
);

CREATE TABLE IF NOT EXISTS questionnaire_responses (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  stage TEXT NOT NULL, -- 'part1' | 'part2'
  answers_json TEXT NOT NULL,
  submitted_late INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS inspiration_files (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  stage TEXT NOT NULL, -- 'part1' | 'part2'
  outfit_index INTEGER, -- NULL for style/accessory bundles, 1..3 for outfit bundles
  storage_key TEXT NOT NULL, -- private local path or Google Drive file ID
  original_filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  upload_status TEXT NOT NULL DEFAULT 'uploaded', -- 'uploaded' | 'expired' | 'failed'
  uploaded_at TEXT NOT NULL,
  retention_expires_at TEXT
);

CREATE TABLE IF NOT EXISTS pinterest_links (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  outfit_index INTEGER,
  url TEXT NOT NULL,
  label TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS required_order_items (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  outfit_index INTEGER,
  aesthetic TEXT NOT NULL,
  category TEXT NOT NULL, -- 'clothing' | 'accessory'
  item_type TEXT NOT NULL,
  size TEXT NOT NULL DEFAULT 'Not specified',
  preference TEXT NOT NULL DEFAULT '',
  avoidance TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  acquisition_status TEXT NOT NULL DEFAULT 'needed', -- 'needed' | 'obtained'
  obtained_at TEXT,
  private_note TEXT NOT NULL DEFAULT '',
  assigned_sourced_item_id TEXT
);

CREATE TABLE IF NOT EXISTS unassigned_sourced_items (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  aesthetic TEXT NOT NULL,
  category TEXT NOT NULL, -- 'clothing' | 'accessory'
  size TEXT NOT NULL DEFAULT 'One Size',
  note TEXT NOT NULL DEFAULT '',
  assigned_order_id TEXT,
  assigned_required_item_id TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS order_notes (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  item_id TEXT,
  text TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS email_logs (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  message_type TEXT NOT NULL, -- 'confirmation' | 'reminder_day5' | 'reminder_day7' | 'shipping'
  recipient TEXT NOT NULL,
  status TEXT NOT NULL,
  error_message TEXT,
  idempotency_key TEXT UNIQUE NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_events (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  summary TEXT NOT NULL,
  actor TEXT NOT NULL DEFAULT 'owner',
  created_at TEXT NOT NULL
);
