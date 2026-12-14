-- Optional price review after database/0000_store.sql. Preserve store edits.
SELECT id, name, size, price AS price_kobo, price / 100.0 AS price_ngn
FROM threepees.products
ORDER BY category, name, size;
