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
  customer_type TEXT NOT NULL DEFAULT 'personal' CHECK(customer_type IN ('personal','business')),
  fulfillment_mode TEXT NOT NULL DEFAULT 'delivery' CHECK(fulfillment_mode IN ('delivery','pickup')),
  landmark TEXT NOT NULL DEFAULT '',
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
CREATE TABLE recipes (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  image TEXT NOT NULL DEFAULT '',
  image_alt TEXT NOT NULL DEFAULT '',
  meta TEXT NOT NULL DEFAULT '',
  intro TEXT NOT NULL DEFAULT '',
  ingredients JSONB NOT NULL DEFAULT '[]'::jsonb,
  steps JSONB NOT NULL DEFAULT '[]'::jsonb,
  product_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  reference_name TEXT NOT NULL DEFAULT '',
  reference_url TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX recipes_status_created ON recipes(status, created_at DESC);
CREATE TABLE staff (
  user_id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disabled')),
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

-- Store full product family, tagline, pack size, and details in PostgreSQL so admin owns every storefront field.
ALTER TABLE threepees.products
  ADD COLUMN IF NOT EXISTS family TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS lead TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS case_pack INTEGER,
  ADD COLUMN IF NOT EXISTS details JSONB NOT NULL DEFAULT '{}'::jsonb;

DO $case_pack_chk$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'products_case_pack_check'
      AND conrelid = 'threepees.products'::regclass
  ) THEN
    ALTER TABLE threepees.products
      ADD CONSTRAINT products_case_pack_check
      CHECK (case_pack IS NULL OR case_pack > 0);
  END IF;
END;
$case_pack_chk$;

UPDATE threepees.products SET family = 'parboiled-rice-1kg', lead = 'For your Sunday jollof, fried rice or everyday rice and stew.', case_pack = NULL, details = '{"uses":["Jollof rice","Fried rice","White rice and stew","Coconut rice"],"usesTitle":"What Can You Make?","origin":"Nigeria"}'::jsonb, description = CASE WHEN description IN ('', 'For your Sunday jollof, fried rice or everyday rice and stew.') THEN 'There’s always room for rice in the kitchen.

Whether it’s Sunday jollof, fried rice or a simple pot of rice and stew, 3Pees Parboiled Rice is for the meals you enjoy every day.

And when you’re thinking of what to give, why not something people will actually use? It’s a practical choice for wedding souvenirs, gift bags, food hampers, staff appreciation gifts and other special occasions.' ELSE description END WHERE id = 'parboiled-rice-1kg' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'parboiled-rice-1kg', lead = 'For your Sunday jollof, fried rice or everyday rice and stew.', case_pack = NULL, details = '{"uses":["Jollof rice","Fried rice","White rice and stew","Coconut rice"],"usesTitle":"What Can You Make?","origin":"Nigeria"}'::jsonb, description = CASE WHEN description IN ('', 'For your Sunday jollof, fried rice or everyday rice and stew.') THEN 'There’s always room for rice in the kitchen.

Whether it’s Sunday jollof, fried rice or a simple pot of rice and stew, 3Pees Parboiled Rice is for the meals you enjoy every day.

And when you’re thinking of what to give, why not something people will actually use? It’s a practical choice for wedding souvenirs, gift bags, food hampers, staff appreciation gifts and other special occasions.' ELSE description END WHERE id = 'parboiled-rice-2kg' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'brown-beans-1kg', lead = 'Clean, pre-picked brown beans. Less time sorting, more time cooking.', case_pack = NULL, details = '{"uses":["Beans porridge","Moi Moi","Akara","Beans and plantain","Ewa Agoyin"],"usesTitle":"What Can You Make?","related":["palm-oil-500ml","pepper-relish-450g","parboiled-rice-1kg"]}'::jsonb, description = CASE WHEN description IN ('', 'Clean, pre-picked brown beans. Less time sorting, more time cooking.') THEN 'There’s always something good you can make with beans and nobody enjoys spending time picking beans before cooking.

That’s why 3Pees Brown Beans comes pre-picked and cleaned, so you can spend less time sorting and get straight to preparing your favourite meals.

Whether you’re cooking beans porridge, making moi moi, frying akara or enjoying beans with plantain, 3Pees Brown Beans is an everyday staple for your kitchen.

And if you’re putting together wedding souvenirs, gift bags, food hampers or staff appreciation packages, why not include something people will actually use? A bag of beans makes a practical addition to any food gift.' ELSE description END WHERE id = 'brown-beans-1kg' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'brown-beans-1kg', lead = 'Clean, pre-picked brown beans. Less time sorting, more time cooking.', case_pack = NULL, details = '{"uses":["Beans porridge","Moi Moi","Akara","Beans and plantain","Ewa Agoyin"],"usesTitle":"What Can You Make?","related":["palm-oil-500ml","pepper-relish-450g","parboiled-rice-1kg"]}'::jsonb, description = CASE WHEN description IN ('', 'Clean, pre-picked brown beans. Less time sorting, more time cooking.') THEN 'There’s always something good you can make with beans and nobody enjoys spending time picking beans before cooking.

That’s why 3Pees Brown Beans comes pre-picked and cleaned, so you can spend less time sorting and get straight to preparing your favourite meals.

Whether you’re cooking beans porridge, making moi moi, frying akara or enjoying beans with plantain, 3Pees Brown Beans is an everyday staple for your kitchen.

And if you’re putting together wedding souvenirs, gift bags, food hampers or staff appreciation packages, why not include something people will actually use? A bag of beans makes a practical addition to any food gift.' ELSE description END WHERE id = 'brown-beans-2kg' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'ofada-brown-rice-1kg', lead = 'For that proper plate of Ofada rice and ayamase, just the way you like it.', case_pack = NULL, details = '{"uses":["Ofada Rice & Ayamase","Ofada Rice & Pepper Stew","Ofada Rice & Fish Stew","Ofada Rice & Vegetable Sauce"],"usesTitle":"What Can You Make?","related":["palm-oil-500ml","pepper-relish-450g","crushed-tomatoes-450g"],"origin":"Nigeria"}'::jsonb, description = CASE WHEN description IN ('', 'For that proper plate of Ofada rice and ayamase, just the way you like it.') THEN 'There’s something special about a good plate of Ofada rice.

Known for its distinct aroma and rich, local taste, Ofada rice has been enjoyed in Nigerian homes for generations.

Named after the Ofada community in Ogun State, 3Pees Ofada Brown Rice is grown right here in Nigeria, bringing you that familiar local rice experience.

Enjoy it with ayamase, pepper sauce or your favourite stew.

And if you’re putting together wedding souvenirs, gift bags, food hampers or staff appreciation packages, why not include something proudly Nigerian that people can actually use?' ELSE description END WHERE id = 'ofada-brown-rice-1kg' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'ofada-brown-rice-1kg', lead = 'For that proper plate of Ofada rice and ayamase, just the way you like it.', case_pack = NULL, details = '{"uses":["Ofada Rice & Ayamase","Ofada Rice & Pepper Stew","Ofada Rice & Fish Stew","Ofada Rice & Vegetable Sauce"],"usesTitle":"What Can You Make?","related":["palm-oil-500ml","pepper-relish-450g","crushed-tomatoes-450g"],"origin":"Nigeria"}'::jsonb, description = CASE WHEN description IN ('', 'For that proper plate of Ofada rice and ayamase, just the way you like it.') THEN 'There’s something special about a good plate of Ofada rice.

Known for its distinct aroma and rich, local taste, Ofada rice has been enjoyed in Nigerian homes for generations.

Named after the Ofada community in Ogun State, 3Pees Ofada Brown Rice is grown right here in Nigeria, bringing you that familiar local rice experience.

Enjoy it with ayamase, pepper sauce or your favourite stew.

And if you’re putting together wedding souvenirs, gift bags, food hampers or staff appreciation packages, why not include something proudly Nigerian that people can actually use?' ELSE description END WHERE id = 'ofada-brown-rice-2kg' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'white-garri-1kg', lead = 'For your favourite soup and a good old bowl of soaked garri.', case_pack = NULL, details = '{"uses":["Eba with Egusi Soup","Eba with Okra Soup","Eba with Efo Riro","Eba with Ogbono Soup","Soaked Garri with Groundnuts, Milk or Sugar"],"usesTitle":"What Can You Make?","related":["brown-beans-1kg","palm-oil-500ml","pepper-relish-450g"]}'::jsonb, description = CASE WHEN description IN ('', 'For your favourite soup and a good old bowl of soaked garri.') THEN 'Some days, it’s hot eba with your favourite soup. Other days, it’s soaked garri with cold water and groundnuts.

Whichever way you enjoy yours, 3Pees White Garri is an everyday staple worth having in your kitchen.

And if you know your garri, you know the little things matter: clean, dry grains, good texture and how it turns out when you make eba.

Putting together wedding souvenirs, food hampers, gift bags or staff appreciation packages? Garri is also a practical addition to a food gift.' ELSE description END WHERE id = 'white-garri-1kg' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'white-garri-1kg', lead = 'For your favourite soup and a good old bowl of soaked garri.', case_pack = NULL, details = '{"uses":["Eba with Egusi Soup","Eba with Okra Soup","Eba with Efo Riro","Eba with Ogbono Soup","Soaked Garri with Groundnuts, Milk or Sugar"],"usesTitle":"What Can You Make?","related":["brown-beans-1kg","palm-oil-500ml","pepper-relish-450g"]}'::jsonb, description = CASE WHEN description IN ('', 'For your favourite soup and a good old bowl of soaked garri.') THEN 'Some days, it’s hot eba with your favourite soup. Other days, it’s soaked garri with cold water and groundnuts.

Whichever way you enjoy yours, 3Pees White Garri is an everyday staple worth having in your kitchen.

And if you know your garri, you know the little things matter: clean, dry grains, good texture and how it turns out when you make eba.

Putting together wedding souvenirs, food hampers, gift bags or staff appreciation packages? Garri is also a practical addition to a food gift.' ELSE description END WHERE id = 'white-garri-2kg' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'white-flour-1kg', lead = 'For your homemade pancakes, chin chin, puff-puff and other kitchen favourites.', case_pack = NULL, details = '{"uses":["Pancakes","Puff-Puff","Chin Chin","Buns","Meat Pie Pastry"],"usesTitle":"What Can You Make?","related":["oat-flour-500g","dates-powder-150g","groundnuts-oil-500ml"]}'::jsonb, description = CASE WHEN description IN ('', 'For your homemade pancakes, chin chin, puff-puff and other kitchen favourites.') THEN 'From making pancakes for breakfast to frying a fresh batch of chin chin or puff-puff, there’s always something you can make with flour.

Whether you’re baking for your family, trying a new recipe or preparing something for your customers, 3Pees White Flour is a kitchen staple worth having around.

And if you’re putting together wedding souvenirs, gift bags, food hampers or staff appreciation packages, a bag of flour is something people can put to good use.' ELSE description END WHERE id = 'white-flour-1kg' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'white-flour-1kg', lead = 'For your homemade pancakes, chin chin, puff-puff and other kitchen favourites.', case_pack = NULL, details = '{"uses":["Pancakes","Puff-Puff","Chin Chin","Buns","Meat Pie Pastry"],"usesTitle":"What Can You Make?","related":["oat-flour-500g","dates-powder-150g","groundnuts-oil-500ml"]}'::jsonb, description = CASE WHEN description IN ('', 'For your homemade pancakes, chin chin, puff-puff and other kitchen favourites.') THEN 'From making pancakes for breakfast to frying a fresh batch of chin chin or puff-puff, there’s always something you can make with flour.

Whether you’re baking for your family, trying a new recipe or preparing something for your customers, 3Pees White Flour is a kitchen staple worth having around.

And if you’re putting together wedding souvenirs, gift bags, food hampers or staff appreciation packages, a bag of flour is something people can put to good use.' ELSE description END WHERE id = 'white-flour-2kg' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'oat-flour-500g', lead = 'For your oat pancakes, favourite baked treats and a good plate of oat swallow.', case_pack = NULL, details = '{"uses":["Oat Pancakes","Oat Swallow","Banana Oat Muffins","Oat Cookies","Oat Waffles"],"usesTitle":"What Can You Make?","related":["dates-powder-150g","white-flour-1kg","groundnuts-oil-500ml"]}'::jsonb, description = CASE WHEN description IN ('', 'For your oat pancakes, favourite baked treats and a good plate of oat swallow.') THEN 'Love making meals with oats but don’t always feel like bringing out the blender?

3Pees Oat Flour takes that extra step off your hands. Whether you’re making pancakes for breakfast, oat swallow with your favourite soup or trying a new baking recipe, it’s already ground and ready for you to mix.

And it’s from a Nigerian-owned food brand, bringing you another way to enjoy oats in the meals you already love.

Putting together food hampers, wedding gift bags or staff appreciation packages? It’s also a useful addition for anyone who enjoys cooking or baking.' ELSE description END WHERE id = 'oat-flour-500g' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'quick-oat-500g', lead = 'For busy mornings when you still want a good breakfast.', case_pack = NULL, details = '{"uses":["Creamy Oat Porridge","Overnight Oats","Banana Oat Pancakes","Baked Oats","Oat Cookies"],"usesTitle":"What Can You Make?","related":["oat-flour-500g","dates-powder-150g","whole-dates-250g"]}'::jsonb, description = CASE WHEN description IN ('', 'For busy mornings when you still want a good breakfast.') THEN 'Some mornings, you just want breakfast without spending too much time in the kitchen.

That’s where 3Pees Quick Oats comes in. Quick to cook, with a soft, creamy texture, it’s an easy choice for your morning bowl of oats.

Enjoy it with milk, bananas, dates or your favourite toppings. You can even use it for overnight oats, pancakes and baked treats.

And the best part? It’s from a Nigerian-owned food brand, giving you another everyday option for your breakfast table.

Putting together food hampers, wedding gift bags or staff appreciation packages? It’s also a practical addition for anyone who enjoys a good breakfast.' ELSE description END WHERE id = 'quick-oat-500g' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'crushed-tomatoes-450g', lead = 'Skip the chopping and blending. Get straight to cooking.', case_pack = NULL, details = '{"uses":["Nigerian Tomato Stew","Jollof Rice","Spaghetti Sauce","Egg Sauce","Jollof Spaghetti"],"usesTitle":"What Can You Make?","related":["parboiled-rice-1kg","pepper-relish-450g","groundnuts-oil-500ml"]}'::jsonb, description = CASE WHEN description IN ('', 'Skip the chopping and blending. Get straight to cooking.') THEN 'You know how making stew starts with washing, chopping and blending tomatoes before you even start cooking?

We’ve taken care of that part.

3Pees Crushed Tomatoes is made from real tomatoes, already crushed and ready for your pot. With no added preservatives, it’s an easy way to get started on your favourite meals without all the tomato prep.

Whether it’s Sunday jollof, a pot of stew or spaghetti sauce, you’ve got one less thing to do in the kitchen.

And if you’re putting together food hampers, wedding gift bags or staff appreciation packages, it’s a useful addition for anyone who loves to cook.' ELSE description END WHERE id = 'crushed-tomatoes-450g' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'pepper-relish-450g', lead = 'All that pepper prep? Already done.', case_pack = NULL, details = '{"uses":["Fried Yam with Pepper Relish","Indomie Noodles with Pepper Relish","Grilled Chicken","Gizdodo","Fried Plantain with Pepper Relish"],"usesTitle":"What Can You Make?","related":["white-garri-1kg","palm-oil-500ml","ofada-brown-rice-1kg"]}'::jsonb, description = CASE WHEN description IN ('', 'All that pepper prep? Already done.') THEN 'Sometimes, all your food needs is a little pepper. But who wants to start chopping and blending just for that?

With 3Pees Pepper Relish, that part is already taken care of. The peppers are prepared and pickled, giving you a peppery, tangy addition to your favourite meals without starting from scratch.

Enjoy it with fried yam, mix it into your noodles or pair it with grilled chicken and gizdodo.

And if you’re putting together food hampers, wedding gift bags or staff appreciation packages, it’s a lovely addition for someone who enjoys a little pepper with their food.' ELSE description END WHERE id = 'pepper-relish-450g' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'groundnuts-oil-500ml', lead = 'For your stews, fried plantain and everyday cooking, with that familiar kulikuli aroma.', case_pack = NULL, details = '{"uses":["Nigerian Tomato Stew","Fried Plantain (Dodo)","Fried Yam","Fried Rice","Vegetable Sauce","Akara"],"usesTitle":"What Can You Make?","related":["crushed-tomatoes-450g","pepper-relish-450g","parboiled-rice-1kg"]}'::jsonb, description = CASE WHEN description IN ('', 'For your stews, fried plantain and everyday cooking, with that familiar kulikuli aroma.') THEN 'If you’ve cooked with kulikuli oil before, you know that familiar groundnut aroma.

3Pees Groundnut Oil brings that traditional flavour to your everyday cooking. Whether you’re frying plantain, making a pot of stew or preparing your favourite Nigerian dishes, it’s an oil you can use in different ways.

Made from groundnuts, it brings a familiar taste of Nigerian cooking into your kitchen.

And if you’re putting together wedding souvenirs, food hampers, gift bags or staff appreciation packages, a bottle of groundnut oil is something people can actually use.' ELSE description END WHERE id = 'groundnuts-oil-500ml' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'groundnuts-oil-500ml', lead = 'For your stews, fried plantain and everyday cooking, with that familiar kulikuli aroma.', case_pack = NULL, details = '{"uses":["Nigerian Tomato Stew","Fried Plantain (Dodo)","Fried Yam","Fried Rice","Vegetable Sauce","Akara"],"usesTitle":"What Can You Make?","related":["crushed-tomatoes-450g","pepper-relish-450g","parboiled-rice-1kg"]}'::jsonb, description = CASE WHEN description IN ('', 'For your stews, fried plantain and everyday cooking, with that familiar kulikuli aroma.') THEN 'If you’ve cooked with kulikuli oil before, you know that familiar groundnut aroma.

3Pees Groundnut Oil brings that traditional flavour to your everyday cooking. Whether you’re frying plantain, making a pot of stew or preparing your favourite Nigerian dishes, it’s an oil you can use in different ways.

Made from groundnuts, it brings a familiar taste of Nigerian cooking into your kitchen.

And if you’re putting together wedding souvenirs, food hampers, gift bags or staff appreciation packages, a bottle of groundnut oil is something people can actually use.' ELSE description END WHERE id = 'groundnuts-oil-1l' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'palm-oil-500ml', lead = 'For your favourite Nigerian soups, stews and that familiar palm oil taste.', case_pack = NULL, details = '{"uses":["Egusi Soup","Efo Riro","Okra Soup","Beans Porridge","Ofada Stew (Ayamase)","Vegetable Sauce"],"usesTitle":"What Can You Make?","related":["groundnuts-oil-500ml","brown-beans-1kg","ofada-brown-rice-1kg","pepper-relish-450g"]}'::jsonb, description = CASE WHEN description IN ('', 'For your favourite Nigerian soups, stews and that familiar palm oil taste.') THEN 'You shouldn’t have to wonder what’s been added to your palm oil.

With 3Pees Palm Oil, there’s no added colouring. Just that familiar palm oil taste for the soups, stews and everyday meals you love.

From your favourite egusi soup and efo riro to beans porridge and everyday stews, it brings that familiar palm oil flavour to the table.

And if you’re putting together wedding souvenirs, food hampers, gift bags or staff appreciation packages, a bottle of palm oil is something people can actually use.' ELSE description END WHERE id = 'palm-oil-500ml' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'palm-oil-500ml', lead = 'For your favourite Nigerian soups, stews and that familiar palm oil taste.', case_pack = NULL, details = '{"uses":["Egusi Soup","Efo Riro","Okra Soup","Beans Porridge","Ofada Stew (Ayamase)","Vegetable Sauce"],"usesTitle":"What Can You Make?","related":["groundnuts-oil-500ml","brown-beans-1kg","ofada-brown-rice-1kg","pepper-relish-450g"]}'::jsonb, description = CASE WHEN description IN ('', 'For your favourite Nigerian soups, stews and that familiar palm oil taste.') THEN 'You shouldn’t have to wonder what’s been added to your palm oil.

With 3Pees Palm Oil, there’s no added colouring. Just that familiar palm oil taste for the soups, stews and everyday meals you love.

From your favourite egusi soup and efo riro to beans porridge and everyday stews, it brings that familiar palm oil flavour to the table.

And if you’re putting together wedding souvenirs, food hampers, gift bags or staff appreciation packages, a bottle of palm oil is something people can actually use.' ELSE description END WHERE id = 'palm-oil-1l' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'popcorn-kernels-300g', lead = 'Movie night, unexpected guests or a little snack break? Just pop and enjoy.', case_pack = NULL, details = '{"directions":["Heat a little cooking oil in a pot with a lid.","Add the popcorn kernels and cover.","Shake the pot gently as the kernels pop.","Once the popping slows, take the pot off the heat.","Add your favourite seasoning and enjoy."],"uses":["Classic Salted Popcorn","Sweet Popcorn","Caramel Popcorn","Spicy Popcorn","Butter Popcorn"],"usesTitle":"What Can You Make?","related":["ripe-plantain-chips-80g","unripe-plantain-chips-200g","sweet-potato-chips-200g"],"preparation":"Pop before eating. Suitable for stovetop preparation or an appropriate popcorn maker."}'::jsonb, description = CASE WHEN description IN ('', 'Movie night, unexpected guests or a little snack break? Just pop and enjoy.') THEN 'Movie picked. Everyone settled. Now, who’s making the popcorn?

With 3Pees Popcorn Kernels, there’s no need to start removing corn from the cob or sorting through kernels. We’ve already taken care of that part.

The kernels come cleaned, sorted and ready to pop, so you can make a fresh bowl of popcorn in minutes.

Whether it’s movie night with the family, friends coming over, a date night at home or something to snack on during your favourite series, you’re only a few pops away.

And because it’s from a Nigerian-owned food brand, you’ve got another local brand to choose for your snack time.

Putting together movie-night gift boxes, birthday gift bags, food hampers or staff appreciation packages? Add a pack for someone who loves a good snack.' ELSE description END WHERE id = 'popcorn-kernels-300g' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'ripe-plantain-chips-80g', lead = 'Making snack time a little sweeter, one crunchy bite at a time.', case_pack = NULL, details = '{"uses":["Movie Nights","Road Trips","Work Breaks","Picnics & Hangouts","Parties & Gift Bags"],"usesTitle":"When Can You Enjoy It?","related":["unripe-plantain-chips-200g","sweet-potato-chips-200g","popcorn-kernels-300g"],"preparation":"Ready to eat."}'::jsonb, description = CASE WHEN description IN ('', 'Making snack time a little sweeter, one crunchy bite at a time.') THEN 'There’s something about the sweet taste of ripe plantain that never gets old.

With 3Pees Ripe Plantain Chips, you’re getting the real thing. Real ripe plantains, sliced and fried into crunchy chips you can enjoy straight from the pack.

Whether you’re watching a movie, taking a break at work, travelling or sharing snacks with friends and family, there’s always room for a little plantain goodness.

And if you’re putting together wedding souvenirs, birthday gift bags, food hampers or staff appreciation packages, why not add a snack everyone already knows and loves?' ELSE description END WHERE id = 'ripe-plantain-chips-80g' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'ripe-plantain-chips-80g', lead = 'Making snack time a little sweeter, one crunchy bite at a time.', case_pack = NULL, details = '{"uses":["Movie Nights","Road Trips","Work Breaks","Picnics & Hangouts","Parties & Gift Bags"],"usesTitle":"When Can You Enjoy It?","related":["unripe-plantain-chips-200g","sweet-potato-chips-200g","popcorn-kernels-300g"],"preparation":"Ready to eat."}'::jsonb, description = CASE WHEN description IN ('', 'Making snack time a little sweeter, one crunchy bite at a time.') THEN 'There’s something about the sweet taste of ripe plantain that never gets old.

With 3Pees Ripe Plantain Chips, you’re getting the real thing. Real ripe plantains, sliced and fried into crunchy chips you can enjoy straight from the pack.

Whether you’re watching a movie, taking a break at work, travelling or sharing snacks with friends and family, there’s always room for a little plantain goodness.

And if you’re putting together wedding souvenirs, birthday gift bags, food hampers or staff appreciation packages, why not add a snack everyone already knows and loves?' ELSE description END WHERE id = 'ripe-plantain-chips-200g' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'unripe-plantain-chips-200g', lead = 'Not a fan of sweet plantain chips? Here’s something crunchy for you.', case_pack = NULL, details = '{"uses":["Movie Nights","Road Trips","Work Breaks","Picnics & Hangouts","Parties & Gift Bags"],"usesTitle":"When Can You Enjoy It?","related":["ripe-plantain-chips-80g","sweet-potato-chips-200g","popcorn-kernels-300g"],"preparation":"Ready to eat."}'::jsonb, description = CASE WHEN description IN ('', 'Not a fan of sweet plantain chips? Here’s something crunchy for you.') THEN 'Some people love their plantain chips sweet. Others just want that good, savoury crunch.

If you’re in the second group, 3Pees Unripe Plantain Chips is for you.

Made from real unripe plantains, sliced and fried into crunchy chips, it’s the kind of snack you can enjoy straight from the pack.

Whether you’re watching your favourite series, taking a break at work, travelling or sharing snacks with friends, there’s always a good time to open a pack.

And if you’re putting together wedding souvenirs, birthday gift bags, food hampers or staff appreciation packages, why not include something people can enjoy?' ELSE description END WHERE id = 'unripe-plantain-chips-200g' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'sweet-potato-chips-200g', lead = 'A little sweetness, a good crunch, and something different for snack time.', case_pack = NULL, details = '{"uses":["Movie Nights","Road Trips","Work & School Breaks","Picnics & Hangouts","Parties & Gift Bags"],"usesTitle":"When Can You Enjoy It?","related":["ripe-plantain-chips-80g","unripe-plantain-chips-200g","popcorn-kernels-300g"],"preparation":"Ready to eat."}'::jsonb, description = CASE WHEN description IN ('', 'A little sweetness, a good crunch, and something different for snack time.') THEN 'Who says snack time has to be the same every day?

If you love a good crunchy snack but want something different from your usual plantain chips, 3Pees Sweet Potato Chips is worth a try.

Made from real sweet potatoes, these chips bring that lovely, slightly sweet potato taste to every bite.

Whether you’re watching a movie, taking a break at work, travelling or sharing snacks with friends and family, there’s always a reason to open a pack.

And if you’re putting together wedding souvenirs, birthday gift bags, food hampers or staff appreciation packages, why not add something a little different for everyone to enjoy?' ELSE description END WHERE id = 'sweet-potato-chips-200g' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'tigernut-seeds-250g', lead = 'Enjoy them as a snack or make your own refreshing tigernut milk at home.', case_pack = NULL, details = '{"uses":["Homemade Tigernut Milk (Kunu Aya)","Tigernut Milk with Dates","Tigernut & Coconut Drink","Tigernut Smoothies","Tigernuts as a Snack"],"usesTitle":"What Can You Make?","related":["whole-dates-250g","dates-powder-150g","quick-oat-500g"],"preparation":"Wash thoroughly before use. If using dried tigernuts, soak in clean water to soften before chewing or blending."}'::jsonb, description = CASE WHEN description IN ('', 'Enjoy them as a snack or make your own refreshing tigernut milk at home.') THEN 'You can buy tigernuts at the market. But knowing how they’ve been handled before they reach your kitchen matters too.

That’s why we take care with ours. 3Pees Tigernuts are sourced from farms, carefully prepared, dried and packed for you, with no added preservatives.

Just real tigernuts, the way you know and love them.

Enjoy them as a snack or soak and blend them with dates and coconut for a refreshing glass of homemade kunu aya.

And if you’re putting together wedding souvenirs, food hampers, gift bags or staff appreciation packages, they’re a thoughtful addition for anyone who enjoys traditional Nigerian favourites.' ELSE description END WHERE id = 'tigernut-seeds-250g' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'whole-dates-250g', lead = 'A little something sweet, straight from the pack.', case_pack = NULL, details = '{"uses":["Homemade Tigernut Milk (Kunu Aya)","Dates & Banana Smoothies","Overnight Oats with Dates","Date Energy Balls","Date-Sweetened Pancakes"],"usesTitle":"What Can You Make?","related":["tigernut-seeds-250g","dates-powder-150g","quick-oat-500g","oat-flour-500g"],"preparation":"Enjoy as a snack or use in recipes. Check for and remove pits before blending or chopping."}'::jsonb, description = CASE WHEN description IN ('', 'A little something sweet, straight from the pack.') THEN 'Dates are naturally sweet. They don’t need anything extra to make them that way.

With 3Pees Whole Dates, it’s about keeping things simple. Carefully sourced from farms, prepared, dried and packed for you, with no added preservatives.

Just the natural sweetness of real dates.

Enjoy them straight from the pack, add a few to your morning oats or blend them with tigernuts to make homemade kunu aya.

And if you’re putting together wedding souvenirs, food hampers, gift bags or staff appreciation packages, they’re a lovely way to share something naturally sweet.' ELSE description END WHERE id = 'whole-dates-250g' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'dates-powder-150g', lead = 'The natural sweetness of dates, without the soaking or blending.', case_pack = NULL, details = '{"uses":["Oats with Dates Powder","Pap (Akamu) with Dates Powder","Banana & Oat Pancakes","Date-Sweetened Smoothies","Homemade Muffins","Tigernut Milk with Dates"],"usesTitle":"What Can You Make?","related":["quick-oat-500g","oat-flour-500g","tigernut-seeds-250g","whole-dates-250g"],"preparation":"Add directly to food or use in recipes. No grinding required."}'::jsonb, description = CASE WHEN description IN ('', 'The natural sweetness of dates, without the soaking or blending.') THEN 'Love the natural sweetness of dates but don’t always want to soak, remove the seeds and blend them yourself?

We’ve made that part easier.

With 3Pees Dates Powder, you get the sweetness of real dates in a powdered form that’s easy to add to your favourite meals.

Sprinkle some into your morning oats, stir it into your pap, add it to pancake batter or blend it into your smoothies.

It’s a simple way to enjoy dates without all the preparation. And with a Nigerian-owned food brand behind it, you’ve got another familiar option for your kitchen.

Putting together wedding souvenirs, food hampers, gift bags or staff appreciation packages? It’s also a thoughtful addition for anyone who enjoys cooking, baking or making their own breakfast.' ELSE description END WHERE id = 'dates-powder-150g' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'zobo-leaves-150g', lead = 'For that refreshing homemade zobo, just the way you like it.', case_pack = NULL, details = '{"directions":["Rinse your zobo leaves thoroughly with clean water.","Add the leaves to a pot of water.","Bring to a boil and simmer for approximately 10–15 minutes.","Add ginger, cloves or pineapple to your taste.","Strain, sweeten if desired and allow to cool.","Refrigerate promptly and serve chilled."],"uses":["Classic Nigerian Zobo","Pineapple & Ginger Zobo","Spiced Zobo with Cloves","Citrus Zobo","Zobo Mocktails"],"usesTitle":"What Can You Make?","related":["whole-dates-250g","dates-powder-150g","tigernut-seeds-250g"],"preparation":"Rinse thoroughly before brewing. Boil in clean water, strain and flavour as desired."}'::jsonb, description = CASE WHEN description IN ('', 'For that refreshing homemade zobo, just the way you like it.') THEN 'A good glass of zobo starts with good leaves.

And when you’re making it for yourself or your family, you want to know what you’re putting in the pot.

That’s why we take care with ours.

3Pees Zobo Leaves are sourced from farms, carefully dried and neatly packaged, so you can enjoy the real taste of hibiscus in every batch you make.

Whether you love yours with ginger, pineapple, cloves or a little extra sweetness, you get to make it just the way you like it.

Making zobo for a family gathering, party or just to keep chilled in your fridge? You’ve got the leaves ready whenever you need them.

And if you’re putting together wedding souvenirs, food hampers, gift bags or staff appreciation packages, it’s a thoughtful addition for anyone who enjoys homemade Nigerian drinks.' ELSE description END WHERE id = 'zobo-leaves-150g' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'zobo-drink-500ml', lead = 'That rich, familiar zobo taste, bottled for you.', case_pack = NULL, details = '{"uses":["Lunch & Dinner","Family Gatherings","Parties & Celebrations","Work Breaks","Picnics & Hangouts","Wedding Souvenirs & Gift Packs"],"usesTitle":"When Can You Enjoy It?","related":["zobo-leaves-150g","popcorn-kernels-300g","ripe-plantain-chips-80g","sweet-potato-chips-200g"],"preparation":"Ready to drink. Best enjoyed chilled."}'::jsonb, description = CASE WHEN description IN ('', 'That rich, familiar zobo taste, bottled for you.') THEN 'Zobo is everywhere. But when you love zobo, you know the taste you’re looking for.

That rich, familiar hibiscus flavour that makes you want another sip.

That’s what 3Pees Zobo Drink is all about. Bringing you the authentic taste of Nigerian zobo, bottled and ready for you to enjoy.

Whether you’re having lunch, sharing a meal with family or hosting friends, there’s always room for a good bottle of zobo.

And if you’re putting together wedding souvenirs, party packs, gift bags or staff appreciation packages, why not share a drink people already know and love?' ELSE description END WHERE id = 'zobo-drink-500ml' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'frozen-meat-pie-150g', lead = 'Keep the meat pies coming, without making them from scratch.', case_pack = 40, details = '{"preparation":"Cook thoroughly according to the instructions on the packaging before serving."}'::jsonb, description = CASE WHEN description IN ('', 'Keep the meat pies coming, without making them from scratch.') THEN 'Your customers love meat pies. But preparing them from scratch every day takes time.

That’s where 3Pees Frozen Meat Pies come in.

Already prepared and stocked frozen, they’re ready for your kitchen whenever you need them. Each pack contains 40 meat pies, weighing 150g each.

Whether you’re running a bakery, restaurant or fast-food outlet, you can spend less time preparing pastries and more time serving your customers.' ELSE description END WHERE id = 'frozen-meat-pie-150g' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'frozen-chicken-pie-150g', lead = 'Keep your customers coming back for chicken pies, without the hassle of making them from scratch.', case_pack = 40, details = '{"origin":"Nigeria","preparation":"Cook thoroughly according to the instructions on the packaging before serving."}'::jsonb, description = CASE WHEN description IN ('', 'Keep your customers coming back for chicken pies, without the hassle of making them from scratch.') THEN 'Your customers want chicken pies. You want a kitchen that can keep up with the orders.

But preparing pastry, making the filling and putting everything together takes time.

That’s where 3Pees Frozen Chicken Pies come in.

Already prepared and stocked frozen, they’re available whenever your kitchen needs them. Each pack contains 40 frozen chicken pies, weighing 150g each.

Whether you run a bakery, restaurant or fast-food outlet, you can spend less time preparing pastries and more time getting orders ready for your customers.' ELSE description END WHERE id = 'frozen-chicken-pie-150g' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'frozen-fish-pie-150g', lead = 'Keep fish pies on your menu without making them from scratch.', case_pack = 40, details = '{"origin":"Nigeria","preparation":"Cook thoroughly according to the instructions on the packaging before serving."}'::jsonb, description = CASE WHEN description IN ('', 'Keep fish pies on your menu without making them from scratch.') THEN 'Your customers enjoy a good fish pie. But preparing the filling, making the dough and putting everything together takes time.

Why start from scratch when that part is already taken care of?

With 3Pees Frozen Fish Pies, your kitchen has one less thing to prepare. Each pack contains 40 frozen fish pies, weighing 150g each, already prepared and stocked frozen for your business.

Whether you run a bakery, restaurant or fast-food outlet, you can focus on preparing orders and serving your customers.

And with regular supply available, keeping fish pies on your menu becomes one less thing to worry about.' ELSE description END WHERE id = 'frozen-fish-pie-150g' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'frozen-beef-samosa-40g', lead = 'Keep the samosas coming, without all the folding and preparation.', case_pack = 100, details = '{"origin":"Nigeria","preparation":"Cook thoroughly according to the instructions on the packaging before serving."}'::jsonb, description = CASE WHEN description IN ('', 'Keep the samosas coming, without all the folding and preparation.') THEN 'Making samosas from scratch takes time. Preparing the filling, folding the pastry and getting everything ready can be a lot of work, especially when you have customers waiting.

Why not leave that part to us?

With 3Pees Frozen Beef Samosas, the preparation is already taken care of. Each pack contains 100 frozen beef samosas, weighing 40g each, prepared and stocked frozen for your business.

Whether you’re running a restaurant, catering for an event or serving customers at a fast-food outlet, you can spend less time preparing samosas and more time getting orders out.' ELSE description END WHERE id = 'frozen-beef-samosa-40g' AND family = '' AND lead = '' AND details = '{}'::jsonb;
UPDATE threepees.products SET family = 'frozen-vegetable-spring-roll-50g', lead = 'All the spring rolls your customers love, without the hours of preparation.', case_pack = 100, details = '{"origin":"Nigeria","preparation":"Cook thoroughly according to the instructions on the packaging before serving."}'::jsonb, description = CASE WHEN description IN ('', 'All the spring rolls your customers love, without the hours of preparation.') THEN 'Spring rolls are always a welcome addition to the menu. But preparing the vegetables, wrapping each roll and getting everything ready takes time.

What if your kitchen could skip all that?

With 3Pees Frozen Vegetable Spring Rolls, the preparation is already taken care of.

Each pack contains 100 frozen vegetable spring rolls, weighing 50g each, prepared and stocked frozen for your business.

Whether you’re running a restaurant, catering for events or serving customers at a fast-food outlet, you can spend less time rolling and wrapping, and more time serving.' ELSE description END WHERE id = 'frozen-vegetable-spring-roll-50g' AND family = '' AND lead = '' AND details = '{}'::jsonb;


ALTER TABLE threepees.orders
  ADD COLUMN IF NOT EXISTS customer_type TEXT NOT NULL DEFAULT 'personal'
  CHECK (customer_type IN ('personal', 'business'));

CREATE UNIQUE INDEX IF NOT EXISTS order_events_payment_reported
  ON threepees.order_events(order_id)
  WHERE status = 'payment_reported';

ALTER TABLE threepees.orders
  ADD COLUMN IF NOT EXISTS fulfillment_mode TEXT NOT NULL DEFAULT 'delivery'
    CHECK (fulfillment_mode IN ('delivery', 'pickup')),
  ADD COLUMN IF NOT EXISTS landmark TEXT NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS threepees.site_settings (
  id TEXT PRIMARY KEY CHECK (id = 'main'),
  announcements_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TEXT NOT NULL
);

ALTER TABLE threepees.site_settings ENABLE ROW LEVEL SECURITY;

INSERT INTO threepees.site_settings(id, announcements_enabled, updated_at)
VALUES ('main', FALSE, to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'))
ON CONFLICT (id) DO NOTHING;

ALTER TABLE threepees.site_settings
  ADD COLUMN IF NOT EXISTS delivery_areas JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS opening_hours JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS pickup_instructions TEXT NOT NULL DEFAULT '';
COMMIT;

SELECT count(*) AS products, sum(stock) AS units
FROM threepees.products
WHERE status = 'published';
