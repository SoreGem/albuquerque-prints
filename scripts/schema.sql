-- Albuquerque Prints database schema (Turso / libSQL / SQLite).
-- Applied by `npm run db:setup`; safe to run more than once.
CREATE TABLE IF NOT EXISTS posters (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL,
  element_symbol TEXT NOT NULL,
  atomic_number INTEGER NOT NULL,
  chemical_code TEXT NOT NULL,
  purity TEXT NOT NULL,
  base_price INTEGER NOT NULL CHECK (base_price >= 0),
  description TEXT NOT NULL,
  image_url TEXT NOT NULL,
  -- JSON array of image URLs in display order; the first is the cover (= image_url)
  images TEXT NOT NULL DEFAULT '[]',
  variants TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  tracking_code TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL CHECK (status IN ('pending_payment', 'received', 'processing', 'shipped', 'delivered', 'cancelled')),
  customer TEXT NOT NULL,
  items TEXT NOT NULL,
  subtotal INTEGER NOT NULL CHECK (subtotal >= 0),
  -- Coupon discount in rupees; the customer pays subtotal - discount.
  discount INTEGER NOT NULL DEFAULT 0 CHECK (discount >= 0),
  coupon_code TEXT,
  -- 'cod': online_amount is the advance and the rest is paid in cash on delivery.
  payment_plan TEXT NOT NULL DEFAULT 'prepaid' CHECK (payment_plan IN ('prepaid', 'cod')),
  -- Rupees charged through Razorpay. NULL on orders placed before this column existed.
  online_amount INTEGER,
  -- Key sent by the checkout page; a repeated request with it returns this order (see orders_request_key_idx).
  request_key TEXT,
  payment_method TEXT NOT NULL CHECK (payment_method IN ('razorpay', 'manual')),
  payment_status TEXT NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid', 'paid', 'failed')),
  razorpay_order_id TEXT UNIQUE,
  razorpay_payment_id TEXT,
  paid_at TEXT,
  courier_name TEXT,
  tracking_url TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS orders_created_at_idx ON orders(created_at DESC);
CREATE INDEX IF NOT EXISTS orders_status_idx ON orders(status);

-- Discount codes, managed under Admin → Coupons. Codes are stored uppercase.
CREATE TABLE IF NOT EXISTS coupons (
  code TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('percent', 'flat')),
  value INTEGER NOT NULL CHECK (value > 0),
  min_order INTEGER NOT NULL DEFAULT 0 CHECK (min_order >= 0),
  max_discount INTEGER CHECK (max_discount IS NULL OR max_discount > 0),
  expires_at TEXT,
  usage_limit INTEGER CHECK (usage_limit IS NULL OR usage_limit > 0),
  -- Counted when an order using the coupon is paid (or placed, for manual orders).
  times_used INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- One row per order whose confirmation email has been sent (or is being sent).
-- Inserting the row first "claims" the email, so the Razorpay verify call and
-- webhook cannot both send it.
-- status: 'sending' (claimed), 'sent' or 'failed' (retried on the next trigger or from Admin → Orders).
CREATE TABLE IF NOT EXISTS order_emails (
  tracking_code TEXT PRIMARY KEY,
  sent_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'sent' CHECK (status IN ('sending', 'sent', 'failed')),
  attempts INTEGER NOT NULL DEFAULT 1,
  last_error TEXT,
  updated_at TEXT
);

-- Admin settings. 'password_hash' is set by the forgot-password flow and then
-- replaces ADMIN_PASSWORD for logging in.
CREATE TABLE IF NOT EXISTS admin_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- One-time admin password reset links. Only a SHA-256 hash of each token is stored.
CREATE TABLE IF NOT EXISTS admin_password_resets (
  token_hash TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used_at TEXT
);
