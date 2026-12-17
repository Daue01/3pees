ALTER TABLE threepees.orders
  ADD COLUMN IF NOT EXISTS customer_type TEXT NOT NULL DEFAULT 'personal'
  CHECK (customer_type IN ('personal', 'business'));

CREATE UNIQUE INDEX IF NOT EXISTS order_events_payment_reported
  ON threepees.order_events(order_id)
  WHERE status = 'payment_reported';
