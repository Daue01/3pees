-- Optional receipt check after database/0000_store.sql.
SELECT CASE
  WHEN to_regclass('threepees.order_receipts') IS NOT NULL
    THEN 'Order receipts are ready.'
  ELSE 'Run database/0000_store.sql first.'
END AS status;
