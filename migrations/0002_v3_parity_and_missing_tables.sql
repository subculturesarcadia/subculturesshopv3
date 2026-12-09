-- Subcultures Shop V3 — Additive D1 Schema Parity Migration
-- Safe to run against an existing D1 database initialized with 0001_initial_d1_schema.sql.
-- Preserves all existing orders, customers, items, notes, and logs.

-- 1. Track payment mode ('stripe' | 'test_mode') on orders
ALTER TABLE orders ADD COLUMN payment_mode TEXT NOT NULL DEFAULT 'stripe';

-- 2. Application settings (admin password hash when ADMIN_PASSWORD secret is not set, sequential order counter)
CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

INSERT OR IGNORE INTO app_settings (key, value, updated_at)
SELECT
  'order_sequence',
  CAST(
    MAX(
      1000,
      COALESCE(
        MAX(
          CASE
            WHEN order_number LIKE 'SUB-%' AND SUBSTR(order_number, 5) GLOB '[0-9]*'
            THEN CAST(SUBSTR(order_number, 5) AS INTEGER)
            ELSE 1000
          END
        ),
        1000
      )
    ) AS TEXT
  ),
  datetime('now')
FROM orders;

-- 3. Customer contact inquiries from /contact
CREATE TABLE IF NOT EXISTS contact_inquiries (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  order_number TEXT,
  topic TEXT NOT NULL DEFAULT 'General Inquiry',
  message TEXT NOT NULL,
  created_at TEXT NOT NULL
);

-- 4. Pending Stripe checkout sessions (prevents Stripe 500-char metadata truncation)
CREATE TABLE IF NOT EXISTS pending_checkouts (
  session_id TEXT PRIMARY KEY,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  shipping_json TEXT NOT NULL,
  marketing_opt_in INTEGER NOT NULL DEFAULT 0,
  items_json TEXT NOT NULL,
  finalized_order_ids_json TEXT,
  created_at TEXT NOT NULL
);

-- 5. Query performance indexes
CREATE INDEX IF NOT EXISTS idx_orders_token_hash ON orders(questionnaire_token_hash);
CREATE INDEX IF NOT EXISTS idx_orders_order_number ON orders(order_number);
CREATE INDEX IF NOT EXISTS idx_orders_stripe_session ON orders(stripe_session_id);
CREATE INDEX IF NOT EXISTS idx_required_items_order ON required_order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_inspiration_files_order ON inspiration_files(order_id);
CREATE INDEX IF NOT EXISTS idx_pinterest_links_order ON pinterest_links(order_id);
CREATE INDEX IF NOT EXISTS idx_questionnaire_order_stage ON questionnaire_responses(order_id, stage);
CREATE INDEX IF NOT EXISTS idx_order_notes_order ON order_notes(order_id);
CREATE INDEX IF NOT EXISTS idx_audit_events_order ON audit_events(order_id);
CREATE INDEX IF NOT EXISTS idx_email_logs_order ON email_logs(order_id);
