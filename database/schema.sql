-- SAFKA E-Commerce Store Database Schema (Cloudflare D1 / SQLite compatible)
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  safka_order_id TEXT UNIQUE,
  serial_number TEXT UNIQUE NOT NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_phone2 TEXT,
  customer_address TEXT NOT NULL,
  governorate_id TEXT NOT NULL,
  governorate_name TEXT,
  city TEXT,
  note TEXT,
  subtotal REAL NOT NULL,
  shipping_cost REAL NOT NULL,
  commission REAL NOT NULL,
  total REAL NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  pricing_snapshot TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_orders_serial_number ON orders(serial_number);
CREATE INDEX IF NOT EXISTS idx_orders_safka_order_id ON orders(safka_order_id);
CREATE INDEX IF NOT EXISTS idx_orders_customer_phone ON orders(customer_phone);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);

CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  product_id TEXT NOT NULL,
  property_id TEXT NOT NULL,
  product_name_snapshot TEXT NOT NULL,
  property_snapshot TEXT NOT NULL,
  unit_price REAL NOT NULL,
  supplier_price_snapshot REAL NOT NULL,
  suggested_price_snapshot REAL,
  commission_snapshot REAL,
  quantity INTEGER NOT NULL,
  line_total REAL NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);

CREATE TABLE IF NOT EXISTS order_status_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  previous_status TEXT,
  new_status TEXT NOT NULL,
  status_ar TEXT NOT NULL,
  rejection_reason TEXT,
  event_payload TEXT,
  event_dedup_key TEXT UNIQUE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_order_status_history_order_id ON order_status_history(order_id);

CREATE TABLE IF NOT EXISTS products_cache (
  product_id TEXT PRIMARY KEY,
  product_data TEXT NOT NULL,
  fetched_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_products_cache_expires_at ON products_cache(expires_at);

CREATE TABLE IF NOT EXISTS shipping_governorates (
  governorate_id TEXT PRIMARY KEY,
  governorate_name TEXT NOT NULL,
  governorate_name_en TEXT,
  price REAL NOT NULL,
  cities TEXT NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  fetched_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS idempotency_keys (
  key TEXT PRIMARY KEY,
  request_hash TEXT NOT NULL,
  order_id INTEGER,
  response_snapshot TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS catalog_products (
  product_id TEXT PRIMARY KEY,
  sort_order INTEGER NOT NULL,
  product_data TEXT NOT NULL,
  synced_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_catalog_products_order ON catalog_products(sort_order);

CREATE TABLE IF NOT EXISTS catalog_sync_meta (
  sync_key TEXT PRIMARY KEY,
  total_upstream_items INTEGER NOT NULL DEFAULT 0,
  synced_count INTEGER NOT NULL DEFAULT 0,
  synced_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);

