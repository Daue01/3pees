-- Optional database check. Paystack keys are configured on the server.
SELECT CASE
  WHEN to_regclass('threepees.orders') IS NULL
    THEN 'Run database/0000_store.sql first.'
  WHEN to_regclass('threepees.payment_attempts') IS NOT NULL
    AND to_regclass('threepees.one_active_checkout') IS NOT NULL
    AND EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'threepees' AND table_name = 'orders'
        AND column_name = 'payment_provider'
    )
    THEN 'Payment tables are ready.'
  ELSE 'Check the payment migrations in supabase/migrations.'
END AS status;
