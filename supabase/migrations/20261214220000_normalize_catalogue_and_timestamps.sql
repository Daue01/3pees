-- Normalize product categories and use PostgreSQL timestamps.
CREATE TABLE IF NOT EXISTS threepees.product_categories (
  id SMALLINT PRIMARY KEY CHECK (id BETWEEN 0 AND 7),
  name TEXT NOT NULL UNIQUE,
  display_order SMALLINT NOT NULL UNIQUE CHECK (display_order BETWEEN 0 AND 7)
);
ALTER TABLE threepees.product_categories ENABLE ROW LEVEL SECURITY;

INSERT INTO threepees.product_categories (id, name, display_order) VALUES
  (0, 'Rice & Staples', 0),
  (1, 'Flour & Oats', 1),
  (2, 'Sauces & Tomatoes', 2),
  (3, 'Cooking Oil', 3),
  (4, 'Chips & Snacks', 4),
  (5, 'Nuts & Dates', 5),
  (6, 'Drinks & Zobo', 6),
  (7, 'Frozen Pastries', 7)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE threepees.products
  ALTER COLUMN category TYPE SMALLINT USING category::SMALLINT;

DO $category_fk$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'products_category_id_fkey'
      AND conrelid = 'threepees.products'::regclass
  ) THEN
    ALTER TABLE threepees.products
      ADD CONSTRAINT products_category_id_fkey
      FOREIGN KEY (category)
      REFERENCES threepees.product_categories (id)
      NOT VALID;
  END IF;

  ALTER TABLE threepees.products
    VALIDATE CONSTRAINT products_category_id_fkey;
END;
$category_fk$;

DO $timestamp_types$
DECLARE
  item RECORD;
BEGIN
  FOR item IN
    SELECT c.table_name, c.column_name
    FROM information_schema.columns AS c
    JOIN (VALUES
      ('products', 'created_at'),
      ('products', 'updated_at'),
      ('media', 'created_at'),
      ('orders', 'created_at'),
      ('orders', 'updated_at'),
      ('order_events', 'created_at'),
      ('range_images', 'updated_at'),
      ('payment_attempts', 'created_at'),
      ('order_receipts', 'created_at')
    ) AS expected(table_name, column_name)
      ON expected.table_name = c.table_name
      AND expected.column_name = c.column_name
    WHERE c.table_schema = 'threepees'
      AND c.data_type = 'text'
  LOOP
    EXECUTE format(
      'ALTER TABLE threepees.%I ALTER COLUMN %I TYPE timestamptz USING %I::timestamptz',
      item.table_name,
      item.column_name,
      item.column_name
    );
  END LOOP;
END;
$timestamp_types$;
