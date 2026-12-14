-- Optional frozen pastry review after database/0000_store.sql.
-- Publication and stock changes belong in the admin dashboard.
SELECT id, name, status, stock
FROM threepees.products
WHERE category = 7
ORDER BY name;
