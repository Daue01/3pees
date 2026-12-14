-- 3PeEs: run this entire file in the Supabase SQL Editor.
-- A new project gets the complete store. Re-running preserves inventory and orders.
BEGIN;

DO $install_store$
BEGIN
IF to_regnamespace('threepees') IS NULL THEN
-- A private schema for the server. Browser roles have no direct database access.
CREATE SCHEMA threepees;
REVOKE ALL ON SCHEMA threepees FROM PUBLIC;
SET LOCAL search_path = threepees, pg_catalog;

CREATE TABLE products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category INTEGER NOT NULL CHECK(category BETWEEN 0 AND 7),
  size TEXT NOT NULL,
  price INTEGER NOT NULL CHECK(price BETWEEN 0 AND 100000000),
  stock INTEGER NOT NULL DEFAULT 0 CHECK(stock >= 0),
  image TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  ingredients TEXT NOT NULL DEFAULT '',
  storage TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published','archived')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX products_status ON products(status,created_at);
CREATE TABLE media (
  id TEXT PRIMARY KEY,
  filename TEXT NOT NULL,
  mime TEXT NOT NULL,
  content BYTEA NOT NULL,
  bytes INTEGER NOT NULL,
  alt TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published')),
  created_at TEXT NOT NULL
);
CREATE TABLE orders (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  tracking_hash TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  address TEXT NOT NULL,
  area TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  subtotal BIGINT NOT NULL CHECK(subtotal>=0),
  delivery INTEGER NOT NULL DEFAULT 0 CHECK(delivery>=0),
  status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new','confirmed','processing','dispatched','delivered','cancelled')),
  payment_status TEXT NOT NULL DEFAULT 'unpaid' CHECK(payment_status IN ('unpaid','paid')),
  payment_reference TEXT NOT NULL DEFAULT '',
  carrier TEXT NOT NULL DEFAULT '',
  tracking_reference TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX orders_created ON orders(created_at);
CREATE INDEX orders_user ON orders(user_id,created_at);
CREATE TABLE order_items (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id),
  product_id TEXT NOT NULL REFERENCES products(id),
  name TEXT NOT NULL,
  size TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK(quantity BETWEEN 1 AND 20),
  price INTEGER NOT NULL CHECK(price>=0)
);
CREATE INDEX items_order ON order_items(order_id);
CREATE TABLE order_events (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id),
  status TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE INDEX events_order ON order_events(order_id,created_at);
CREATE TABLE audit (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  action TEXT NOT NULL,
  record_id TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE order_requests (
  key TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id)
);

CREATE TABLE range_images (profile_id TEXT PRIMARY KEY, media_id TEXT NOT NULL REFERENCES media(id), updated_at TEXT NOT NULL);
CREATE INDEX range_images_media ON range_images(media_id);
ALTER TABLE orders ADD COLUMN payment_provider TEXT NOT NULL DEFAULT '';
CREATE INDEX orders_payment_reference ON orders(payment_provider,payment_reference);
CREATE TABLE payment_attempts (
  reference TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id),
  provider TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'initializing',
  authorization_url TEXT,
  created_at TEXT NOT NULL
);
CREATE UNIQUE INDEX payment_attempts_order ON payment_attempts(order_id);
CREATE TABLE IF NOT EXISTS order_receipts (
  order_id TEXT PRIMARY KEY REFERENCES orders(id),
  receipt_number TEXT NOT NULL UNIQUE,
  snapshot TEXT NOT NULL,
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE rate_limits (
  key TEXT NOT NULL,
  period INTEGER NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY(key, period)
);
CREATE INDEX items_product ON order_items(product_id);
CREATE INDEX requests_order ON order_requests(order_id);

CREATE FUNCTION reserve_stock() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  UPDATE threepees.products SET stock = stock - NEW.quantity
  WHERE id = NEW.product_id AND status = 'published' AND stock >= NEW.quantity;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'insufficient_stock';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER reserve_stock BEFORE INSERT ON order_items
FOR EACH ROW EXECUTE FUNCTION reserve_stock();

CREATE FUNCTION restore_stock() RETURNS trigger
LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  UPDATE threepees.products p SET stock = p.stock + i.qty
  FROM (SELECT product_id, SUM(quantity) AS qty FROM threepees.order_items
        WHERE order_id = NEW.id GROUP BY product_id) i
  WHERE p.id = i.product_id;
  RETURN NEW;
END;
$$;
CREATE TRIGGER cancel_restock AFTER UPDATE OF status ON orders
FOR EACH ROW WHEN (NEW.status = 'cancelled' AND OLD.status <> 'cancelled')
EXECUTE FUNCTION restore_stock();

-- Only the server database owner accesses these tables.
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE media ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE range_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE rate_limits ENABLE ROW LEVEL SECURITY;

-- Document prices in kobo. Existing availability and order history are preserved.
INSERT INTO products(id,name,category,size,price,stock,image,description,ingredients,storage,status,created_at,updated_at) VALUES('parboiled-rice-1kg','Parboiled Rice',0,'1 kg',360000,5,'images/parboiled-rice-1kg.webp','For your Sunday jollof, fried rice or everyday rice and stew.','','Store in a cool, dry place, away from moisture and direct sunlight. Once opened, keep in a clean, airtight container.','published',to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
INSERT INTO products(id,name,category,size,price,stock,image,description,ingredients,storage,status,created_at,updated_at) VALUES('parboiled-rice-2kg','Parboiled Rice',0,'2 kg',720000,5,'images/parboiled-rice-2kg.webp','For your Sunday jollof, fried rice or everyday rice and stew.','','Store in a cool, dry place, away from moisture and direct sunlight. Once opened, keep in a clean, airtight container.','published',to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
INSERT INTO products(id,name,category,size,price,stock,image,description,ingredients,storage,status,created_at,updated_at) VALUES('brown-beans-1kg','Brown Beans',0,'1 kg',480000,5,'images/brown-beans-1kg.webp','Clean, pre-picked brown beans. Less time sorting, more time cooking.','','Store in a cool, dry place, away from moisture and direct sunlight. Once opened, keep in a clean, airtight container to maintain freshness.','published',to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
INSERT INTO products(id,name,category,size,price,stock,image,description,ingredients,storage,status,created_at,updated_at) VALUES('brown-beans-2kg','Brown Beans',0,'2 kg',960000,5,'images/brown-beans-2kg.webp','Clean, pre-picked brown beans. Less time sorting, more time cooking.','','Store in a cool, dry place, away from moisture and direct sunlight. Once opened, keep in a clean, airtight container to maintain freshness.','published',to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
INSERT INTO products(id,name,category,size,price,stock,image,description,ingredients,storage,status,created_at,updated_at) VALUES('ofada-brown-rice-1kg','Ofada (Brown Rice)',0,'1 kg',480000,5,'images/ofada-brown-rice-1kg.webp','For that proper plate of Ofada rice and ayamase, just the way you like it.','','Store in a cool, dry place, away from moisture and direct sunlight. Once opened, keep in a clean, airtight container.','published',to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
INSERT INTO products(id,name,category,size,price,stock,image,description,ingredients,storage,status,created_at,updated_at) VALUES('ofada-brown-rice-2kg','Ofada (Brown Rice)',0,'2 kg',960000,5,'images/ofada-brown-rice-2kg.webp','For that proper plate of Ofada rice and ayamase, just the way you like it.','','Store in a cool, dry place, away from moisture and direct sunlight. Once opened, keep in a clean, airtight container.','published',to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
INSERT INTO products(id,name,category,size,price,stock,image,description,ingredients,storage,status,created_at,updated_at) VALUES('white-garri-1kg','White Garri',0,'1 kg',300000,5,'images/white-garri-1kg.webp','For your favourite soup and a good old bowl of soaked garri.','','Store in a cool, dry place, away from moisture and direct sunlight. Once opened, transfer to a clean, dry, airtight container to keep moisture out.','published',to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
INSERT INTO products(id,name,category,size,price,stock,image,description,ingredients,storage,status,created_at,updated_at) VALUES('white-garri-2kg','White Garri',0,'2 kg',600000,5,'images/white-garri-2kg.webp','For your favourite soup and a good old bowl of soaked garri.','','Store in a cool, dry place, away from moisture and direct sunlight. Once opened, transfer to a clean, dry, airtight container to keep moisture out.','published',to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
INSERT INTO products(id,name,category,size,price,stock,image,description,ingredients,storage,status,created_at,updated_at) VALUES('white-flour-1kg','White Flour',1,'1 kg',360000,5,'images/white-flour-1kg.webp','For your homemade pancakes, chin chin, puff-puff and other kitchen favourites.','','Store in a cool, dry place, away from moisture and direct sunlight. Once opened, keep in a clean, dry, airtight container to protect against moisture and pests.','published',to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
INSERT INTO products(id,name,category,size,price,stock,image,description,ingredients,storage,status,created_at,updated_at) VALUES('white-flour-2kg','White Flour',1,'2 kg',720000,5,'images/white-flour-2kg.webp','For your homemade pancakes, chin chin, puff-puff and other kitchen favourites.','','Store in a cool, dry place, away from moisture and direct sunlight. Once opened, keep in a clean, dry, airtight container to protect against moisture and pests.','published',to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
INSERT INTO products(id,name,category,size,price,stock,image,description,ingredients,storage,status,created_at,updated_at) VALUES('oat-flour-500g','Oat Flour',1,'500 g',264000,5,'images/oat-flour-500g.webp','For your oat pancakes, favourite baked treats and a good plate of oat swallow.','','Store in a cool, dry place, away from moisture, heat and direct sunlight. Once opened, keep in a clean, dry, airtight container. Refrigeration in a sealed container can help maintain freshness.','published',to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
INSERT INTO products(id,name,category,size,price,stock,image,description,ingredients,storage,status,created_at,updated_at) VALUES('quick-oat-500g','Quick Oats',1,'500 g',264000,5,'images/quick-oat-500g.webp','For busy mornings when you still want a good breakfast.','','Store in a cool, dry place, away from moisture, heat and direct sunlight. Once opened, keep in a clean, dry, airtight container to maintain freshness.','published',to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
INSERT INTO products(id,name,category,size,price,stock,image,description,ingredients,storage,status,created_at,updated_at) VALUES('crushed-tomatoes-450g','Crushed Tomatoes',2,'450 g',258000,5,'images/crushed-tomatoes-450g.webp','Skip the chopping and blending. Get straight to cooking.','','Keep unopened according to the instructions on the packaging. Once opened, refrigerate promptly in a clean, covered container and use within the period recommended on the pack.','published',to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
INSERT INTO products(id,name,category,size,price,stock,image,description,ingredients,storage,status,created_at,updated_at) VALUES('pepper-relish-450g','Pepper Relish (Pickled)',2,'450 g',258000,5,'images/pepper-relish-450g.webp','All that pepper prep? Already done.','','Follow the storage instructions on the packaging before opening. Refrigerate after opening, use a clean spoon when serving, and consume within the period stated on the product label.','published',to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
INSERT INTO products(id,name,category,size,price,stock,image,description,ingredients,storage,status,created_at,updated_at) VALUES('groundnuts-oil-500ml','Groundnut (Kulikuli) Oil',3,'500 ml',420000,5,'images/groundnuts-oil-500ml.webp','For your stews, fried plantain and everyday cooking, with that familiar kulikuli aroma.','','Store in a cool, dry place, away from heat and direct sunlight. Keep the bottle tightly closed after use.','published',to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
INSERT INTO products(id,name,category,size,price,stock,image,description,ingredients,storage,status,created_at,updated_at) VALUES('groundnuts-oil-1l','Groundnut (Kulikuli) Oil',3,'1 litre',840000,5,'images/groundnuts-oil-1l.webp','For your stews, fried plantain and everyday cooking, with that familiar kulikuli aroma.','','Store in a cool, dry place, away from heat and direct sunlight. Keep the bottle tightly closed after use.','published',to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
INSERT INTO products(id,name,category,size,price,stock,image,description,ingredients,storage,status,created_at,updated_at) VALUES('palm-oil-500ml','Palm Oil',3,'500 ml',192000,5,'images/palm-oil-500ml.webp','For your favourite Nigerian soups, stews and that familiar palm oil taste.','','Store in a cool, dry place, away from heat and direct sunlight. Keep the bottle tightly closed after use.','published',to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
INSERT INTO products(id,name,category,size,price,stock,image,description,ingredients,storage,status,created_at,updated_at) VALUES('palm-oil-1l','Palm Oil',3,'1 litre',384000,5,'images/palm-oil-1l.webp','For your favourite Nigerian soups, stews and that familiar palm oil taste.','','Store in a cool, dry place, away from heat and direct sunlight. Keep the bottle tightly closed after use.','published',to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
INSERT INTO products(id,name,category,size,price,stock,image,description,ingredients,storage,status,created_at,updated_at) VALUES('popcorn-kernels-300g','Popcorn Kernels',4,'300 g',180000,5,'images/popcorn-kernels-300g.webp','Movie night, unexpected guests or a little snack break? Just pop and enjoy.','','Store in a cool, dry place, away from heat and direct sunlight. Once opened, keep in a clean, dry, airtight container to protect the kernels from moisture loss.','published',to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
INSERT INTO products(id,name,category,size,price,stock,image,description,ingredients,storage,status,created_at,updated_at) VALUES('ripe-plantain-chips-80g','Ripe Plantain Chips',4,'80 g',100000,5,'images/ripe-plantain-chips-80g.webp','Making snack time a little sweeter, one crunchy bite at a time.','','Store in a cool, dry place, away from heat, moisture and direct sunlight. Once opened, reseal tightly or transfer to an airtight container to help maintain freshness.','published',to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
INSERT INTO products(id,name,category,size,price,stock,image,description,ingredients,storage,status,created_at,updated_at) VALUES('ripe-plantain-chips-200g','Ripe Plantain Chips',4,'200 g',260000,5,'images/ripe-plantain-chips-200g.webp','Making snack time a little sweeter, one crunchy bite at a time.','','Store in a cool, dry place, away from heat, moisture and direct sunlight. Once opened, reseal tightly or transfer to an airtight container to help maintain freshness.','published',to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
INSERT INTO products(id,name,category,size,price,stock,image,description,ingredients,storage,status,created_at,updated_at) VALUES('unripe-plantain-chips-200g','Unripe Plantain Chips',4,'200 g',260000,5,'images/unripe-plantain-chips-200g.webp','Not a fan of sweet plantain chips? Here’s something crunchy for you.','','Store in a cool, dry place, away from heat, moisture and direct sunlight. Once opened, reseal tightly or transfer to an airtight container to help maintain freshness.','published',to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
INSERT INTO products(id,name,category,size,price,stock,image,description,ingredients,storage,status,created_at,updated_at) VALUES('sweet-potato-chips-200g','Sweet Potato Chips',4,'200 g',260000,5,'images/sweet-potato-chips-200g.webp','A little sweetness, a good crunch, and something different for snack time.','','Store in a cool, dry place, away from heat, moisture and direct sunlight. Once opened, reseal tightly or transfer to a clean, airtight container to help maintain freshness.','published',to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
INSERT INTO products(id,name,category,size,price,stock,image,description,ingredients,storage,status,created_at,updated_at) VALUES('tigernut-seeds-250g','Tigernuts',5,'250 g',120000,5,'images/tigernut-seeds-250g.webp','Enjoy them as a snack or make your own refreshing tigernut milk at home.','','Store in a cool, dry place, away from moisture and direct sunlight. Once opened, keep in a clean, dry, airtight container.','published',to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
INSERT INTO products(id,name,category,size,price,stock,image,description,ingredients,storage,status,created_at,updated_at) VALUES('whole-dates-250g','Whole Dates',5,'250 g',180000,5,'images/whole-dates-250g.webp','A little something sweet, straight from the pack.','','Store in a cool, dry place, away from heat, moisture and direct sunlight. Keep tightly sealed after opening and follow any refrigeration instructions on the packaging.','published',to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
INSERT INTO products(id,name,category,size,price,stock,image,description,ingredients,storage,status,created_at,updated_at) VALUES('dates-powder-150g','Dates Powder',5,'150 g',206500,5,'images/dates-powder-150g.webp','The natural sweetness of dates, without the soaking or blending.','','Store in a cool, dry place, away from heat, moisture and direct sunlight. Once opened, keep tightly sealed in a clean, dry, airtight container to prevent clumping.','published',to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
INSERT INTO products(id,name,category,size,price,stock,image,description,ingredients,storage,status,created_at,updated_at) VALUES('zobo-leaves-150g','Zobo Leaves',6,'150 g',216000,5,'images/zobo-leaves-150g.webp','For that refreshing homemade zobo, just the way you like it.','','Store in a cool, dry place, away from heat, moisture and direct sunlight. Once opened, keep in a clean, dry, airtight container to maintain freshness.','published',to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
INSERT INTO products(id,name,category,size,price,stock,image,description,ingredients,storage,status,created_at,updated_at) VALUES('zobo-drink-500ml','Zobo Drink',6,'500 ml',65000,5,'images/zobo-drink-500ml.webp','That rich, familiar zobo taste, bottled for you.','','Follow the instructions on the bottle. Refrigerate after opening and consume within the period stated on the label.','published',to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
INSERT INTO products(id,name,category,size,price,stock,image,description,ingredients,storage,status,created_at,updated_at) VALUES('frozen-meat-pie-150g','Frozen Meat Pie',7,'150 g',2150000,5,'images/frozen-meat-pie-150g.webp','Keep the meat pies coming, without making them from scratch.','','Keep frozen until ready to prepare. Follow the temperature and storage instructions on the packaging.','published',to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
INSERT INTO products(id,name,category,size,price,stock,image,description,ingredients,storage,status,created_at,updated_at) VALUES('frozen-chicken-pie-150g','Frozen Chicken Pie',7,'150 g',2150000,5,'images/frozen-chicken-pie-150g.webp','Keep your customers coming back for chicken pies, without the hassle of making them from scratch.','','Keep frozen until ready to prepare. Follow the temperature and storage instructions on the packaging.','published',to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
INSERT INTO products(id,name,category,size,price,stock,image,description,ingredients,storage,status,created_at,updated_at) VALUES('frozen-fish-pie-150g','Frozen Fish Pie',7,'150 g',2150000,5,'images/frozen-fish-pie-150g.webp','Keep fish pies on your menu without making them from scratch.','','Keep frozen until ready to prepare. Follow the temperature and storage instructions on the packaging.','published',to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
INSERT INTO products(id,name,category,size,price,stock,image,description,ingredients,storage,status,created_at,updated_at) VALUES('frozen-beef-samosa-40g','Frozen Beef Samosa',7,'40 g',2687500,5,'images/frozen-beef-samosa-40g.webp','Keep the samosas coming, without all the folding and preparation.','','Keep frozen until ready to prepare. Follow the temperature and storage instructions on the packaging.','published',to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
INSERT INTO products(id,name,category,size,price,stock,image,description,ingredients,storage,status,created_at,updated_at) VALUES('frozen-vegetable-spring-roll-50g','Frozen Vegetable Spring Roll',7,'50 g',2687500,5,'images/frozen-vegetable-spring-roll-50g.webp','All the spring rolls your customers love, without the hours of preparation.','','Keep frozen until ready to prepare. Follow the temperature and storage instructions on the packaging.','published',to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
END IF;

-- Upgrade an installation that only ran the original store migration.
IF to_regclass('threepees.one_active_checkout') IS NULL THEN
-- Keep failed references for webhook reconciliation, with only one active checkout.
DROP INDEX threepees.payment_attempts_order;
CREATE INDEX payment_attempts_order ON threepees.payment_attempts(order_id, created_at);
CREATE UNIQUE INDEX one_active_checkout ON threepees.payment_attempts(order_id)
  WHERE status IN ('initializing', 'initialized');
END IF;
END;
$install_store$;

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

COMMIT;

SELECT count(*) AS products, sum(stock) AS units
FROM threepees.products
WHERE status = 'published';
