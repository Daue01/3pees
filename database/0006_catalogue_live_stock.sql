-- Optional inventory review after database/0000_store.sql.
-- Reservations and admin changes must survive a repeat setup.
SELECT status, count(*) AS products, sum(stock) AS units
FROM threepees.products
GROUP BY status
ORDER BY status;
