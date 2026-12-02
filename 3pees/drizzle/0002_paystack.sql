ALTER TABLE orders ADD COLUMN payment_provider TEXT NOT NULL DEFAULT '';
CREATE INDEX orders_payment_reference ON orders(payment_provider,payment_reference);
CREATE TABLE payment_attempts (
  reference TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id),
  provider TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'initialized',
  created_at TEXT NOT NULL
);
CREATE INDEX payment_attempts_order ON payment_attempts(order_id,created_at);
