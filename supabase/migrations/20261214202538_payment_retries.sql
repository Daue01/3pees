-- Keep failed references for webhook reconciliation, with only one active checkout.
DROP INDEX threepees.payment_attempts_order;
CREATE INDEX payment_attempts_order ON threepees.payment_attempts(order_id, created_at);
CREATE UNIQUE INDEX one_active_checkout ON threepees.payment_attempts(order_id)
  WHERE status IN ('initializing', 'initialized');
