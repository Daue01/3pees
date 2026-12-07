CREATE TABLE IF NOT EXISTS order_receipts (
  order_id TEXT PRIMARY KEY REFERENCES orders(id),
  receipt_number TEXT NOT NULL UNIQUE,
  snapshot TEXT NOT NULL,
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL
);
