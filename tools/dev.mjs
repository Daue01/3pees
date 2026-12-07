import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";

const PORT = Number(process.env.PORT) || 3000;
const root = process.cwd();
const dataDir = path.join(root, ".data");
const mediaDir = path.join(dataDir, "media");

fs.mkdirSync(dataDir, { recursive: true });
fs.mkdirSync(mediaDir, { recursive: true });

// 1. Initialize SQLite Database
const dbFile = path.join(dataDir, "store.db");
const sql = new DatabaseSync(dbFile);

// Apply migrations
const dbDir = path.join(root, "database");
const migrations = fs
  .readdirSync(dbDir)
  .filter((f) => f.endsWith(".sql"))
  .sort()
  .map((f) => fs.readFileSync(path.join(dbDir, f), "utf8"))
  .join("\n");

try {
  sql.exec(migrations);
} catch (e) {
  if (!String(e.message).includes("already exists")) {
    console.warn("Migration notice:", e.message);
  }
}

// The combined migration run above stops when it reaches an already-created
// table in an existing local database. Apply additive checkout schema parts
// independently so local databases still pick them up.
const orderColumns = new Set(
  sql.prepare("PRAGMA table_info(orders)").all().map((column) => column.name),
);
if (orderColumns.size) {
  if (!orderColumns.has("payment_provider"))
    sql.exec("ALTER TABLE orders ADD COLUMN payment_provider TEXT NOT NULL DEFAULT ''");
  sql.exec(
    "CREATE INDEX IF NOT EXISTS orders_payment_reference ON orders(payment_provider,payment_reference)",
  );
  const attempts = sql
    .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='payment_attempts'")
    .get();
  if (!attempts)
    sql.exec(
      "CREATE TABLE payment_attempts (reference TEXT PRIMARY KEY,order_id TEXT NOT NULL REFERENCES orders(id),provider TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'initialized',created_at TEXT NOT NULL)",
    );
  sql.exec(
    "CREATE INDEX IF NOT EXISTS payment_attempts_order ON payment_attempts(order_id,created_at)",
  );
}

sql.exec(fs.readFileSync(path.join(dbDir, "0003_document_prices.sql"), "utf8"));
sql.exec(fs.readFileSync(path.join(dbDir, "0005_order_receipts.sql"), "utf8"));
sql.exec(
  "CREATE TABLE IF NOT EXISTS local_migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL)",
);
for (const migrationName of [
  "0004_publish_frozen_pastries.sql",
  "0006_catalogue_live_stock.sql",
]) {
  const applied = sql
    .prepare("SELECT name FROM local_migrations WHERE name=?")
    .get(migrationName);
  if (!applied) {
    sql.exec(fs.readFileSync(path.join(dbDir, migrationName), "utf8"));
    sql
      .prepare("INSERT INTO local_migrations(name,applied_at) VALUES(?,?)")
      .run(migrationName, new Date().toISOString());
  }
}

// D1 Database Interface
function statement(query, args = []) {
  return {
    bind(...params) {
      return statement(query, params);
    },
    async first() {
      return sql.prepare(query).get(...args) || null;
    },
    async all() {
      return { results: sql.prepare(query).all(...args) };
    },
    async run() {
      const result = sql.prepare(query).run(...args);
      return { meta: { changes: result.changes } };
    },
  };
}

const DB = {
  prepare: (query) => statement(query),
  async batch(stmts) {
    sql.exec("BEGIN");
    try {
      const values = [];
      for (const s of stmts) values.push(await s.run());
      sql.exec("COMMIT");
      return values;
    } catch (e) {
      sql.exec("ROLLBACK");
      throw e;
    }
  },
};

// R2 Storage Interface
const BUCKET = {
  async put(key, value) {
    fs.writeFileSync(path.join(mediaDir, path.basename(key)), Buffer.from(value));
  },
  async get(key) {
    const f = path.join(mediaDir, path.basename(key));
    if (!fs.existsSync(f)) return null;
    return { body: fs.readFileSync(f) };
  },
  async delete(key) {
    const f = path.join(mediaDir, path.basename(key));
    if (fs.existsSync(f)) fs.unlinkSync(f);
  },
};

// Seed initial sample catalogue if empty
const catalogueSeed = JSON.parse(
  fs.readFileSync(path.join(root, "backend/catalogue-seed.json"), "utf8"),
);
const catalogueBrief = JSON.parse(
  fs.readFileSync(path.join(root, "backend/catalogue-brief.json"), "utf8"),
);
const suppliedSamples = JSON.parse(
  fs.readFileSync(path.join(root, "backend/supplied-samples.json"), "utf8"),
);

const primarySeven = [
  {
    id: "white-flour",
    name: "White Flour",
    category: 1,
    size: "1 kg / 2 kg",
    price: 2400,
    image: "images/white-flour.png",
    tag: "Everyday staple",
    desc: "An all-purpose flour for the everyday baking and cooking that brings your kitchen to life. Perfect for pastries, pancakes, and bread.",
    ingredients: "Wheat flour. Contains wheat and gluten.",
    storage: "Keep sealed in a cool, dry place. Transfer opened flour to a clean, airtight food container.",
    stock: 25,
  },
  {
    id: "white-garri",
    name: "White Garri",
    category: 0,
    size: "1 kg / 2 kg",
    price: 2200,
    image: "images/white-garri.png",
    tag: "Pantry favourite",
    desc: "A familiar cassava staple for the meals, sides and everyday traditions you enjoy at home. Ideal for smooth eba or drinking.",
    ingredients: "Cassava. Check the final pack for full ingredient and allergen information.",
    storage: "Keep dry, tightly sealed and away from moisture. Use a clean, dry scoop when serving.",
    stock: 30,
  },
  {
    id: "dates",
    name: "Dates",
    category: 5,
    size: "250 g",
    price: 3500,
    image: "images/dates.png",
    tag: "Naturally sweet",
    desc: "A naturally sweet pantry favourite to enjoy as a snack, natural sweetener, or add to your next kitchen creation.",
    ingredients: "Dates. Naturally sweet dried dates.",
    storage: "Keep sealed in a cool, dry place and follow refrigeration guidance after opening.",
    stock: 20,
  },
  {
    id: "zobo-leaves",
    name: "Zobo Leaves",
    category: 6,
    size: "Pack of 500 g",
    price: 1800,
    image: "images/zobo-leaves.png",
    tag: "Refreshing & natural",
    desc: "Dried hibiscus leaves for preparing your own authentic zobo drink, with the natural flavours and sweetness you prefer.",
    ingredients: "Dried hibiscus leaves.",
    storage: "Keep the dried leaves sealed and dry. Refrigerate prepared drinks promptly.",
    stock: 40,
  },
  {
    id: "tigernuts",
    name: "Tigernuts",
    category: 5,
    size: "250 g",
    price: 2500,
    image: "images/tigernuts.png",
    tag: "Nutrient rich",
    desc: "A versatile pantry ingredient for familiar snacks and homemade tigernut milk (kunu aya). Packed with natural nutrients and fibre.",
    ingredients: "Tigernuts. High in natural fibre.",
    storage: "Store sealed in a cool, dry place.",
    stock: 25,
  },
  {
    id: "popcorn-kernels",
    name: "Popcorn Kernels",
    category: 4,
    size: "500 g",
    price: 2000,
    image: "images/popcorn-kernels.png",
    tag: "Movie night favourite",
    desc: "Make your own warm, freshly popped snack for sharing, movie nights and little moments at home.",
    ingredients: "Popcorn maize kernels.",
    storage: "Keep tightly sealed in a cool, dry place, away from moisture and direct heat.",
    stock: 35,
  },
  {
    id: "ofada-rice",
    name: "Ofada Brown Rice",
    category: 0,
    size: "1 kg / 2 kg",
    price: 4200,
    image: "images/ofada-rice.png",
    tag: "Heritage favourite",
    desc: "A flavourful rice staple for the comforting dishes and familiar flavours of your everyday table. Pairs perfectly with ayamase pepper sauce.",
    ingredients: "Ofada brown rice.",
    storage: "Store dry rice in a sealed container in a cool, dry place.",
    stock: 20,
  },
];

const prodCount = sql.prepare("SELECT count(*) AS n FROM products").get();
if (!prodCount || prodCount.n === 0) {
  const baseTime = Date.now() - 3600000;
  console.log("Seeding primary 7 3PeEs products with uploaded packaging...");
  const seenIds = new Set();
  primarySeven.forEach((p, i) => {
    seenIds.add(p.id);
    const t = new Date(baseTime + i * 1000).toISOString();
    sql
      .prepare(
        `INSERT OR IGNORE INTO products(id,name,category,size,price,stock,image,description,ingredients,storage,status,created_at,updated_at)
         VALUES(?,?,?,?,?,?,?,?,?,?,'published',?,?)`,
      )
      .run(
        p.id,
        p.name,
        p.category,
        p.size,
        p.price * 100,
        p.stock,
        p.image,
        p.desc,
        p.ingredients,
        p.storage,
        t,
        t,
      );
  });

  catalogueSeed.forEach((p, i) => {
    if (seenIds.has(p.id)) return;
    const t = new Date(baseTime + (primarySeven.length + i) * 1000).toISOString();
    sql
      .prepare(
        `INSERT OR IGNORE INTO products(id,name,category,size,price,stock,image,description,ingredients,storage,status,created_at,updated_at)
         VALUES(?,?,?,?,?,10,?,?,?,?,'published',?,?)`,
      )
      .run(
        p.id,
        p.name,
        p.category,
        p.size,
        p.price * 100,
        "images/" + p.image + ".jpg",
        p.desc,
        p.ingredients,
        p.storage,
        t,
        t,
      );
  });
}

// 2. Prepare Worker API
const devAdminEmail = "admin@3pees.local";
const adminHash = createHash("sha256").update(devAdminEmail).digest("hex");

let apiCode = fs
  .readFileSync(path.join(root, "backend/api.js"), "utf8")
  .replace(/^import \{ OWNER_EMAIL_HASH \}.+;$/m, `const OWNER_EMAIL_HASH="${adminHash}";`)
  .replace(/^import seed .+;$/m, `const seed=${JSON.stringify(catalogueSeed)};`)
  .replace(
    /^import suppliedSamples .+;$/m,
    () => `const suppliedSamples=${JSON.stringify(suppliedSamples)};`,
  )
  .replace(
    /^import catalogueBrief .+;$/m,
    () => `const catalogueBrief=${JSON.stringify(catalogueBrief)};`,
  );

const { api, mediaResponse } = await import(
  "data:text/javascript;base64," + Buffer.from(apiCode).toString("base64")
);

const assetTypes = {
  ".html": "text/html;charset=utf-8",
  ".js": "text/javascript;charset=utf-8",
  ".css": "text/css;charset=utf-8",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".mp4": "video/mp4",
  ".json": "application/json",
  ".ico": "image/x-icon",
};

const assetsSet = new Set();
function indexDir(dir, prefix = "") {
  if (!fs.existsSync(dir)) return;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    const rel = prefix ? `${prefix}/${e.name}` : e.name;
    if (e.isDirectory()) {
      indexDir(f, rel);
    } else {
      assetsSet.add("/" + rel);
    }
  }
}
for (const d of ["css", "js", "images"]) indexDir(path.join(root, d), d);
for (const e of fs.readdirSync(root, { withFileTypes: true })) {
  if (e.isFile() && e.name.endsWith(".html")) assetsSet.add("/" + e.name);
}

const env = { DB, BUCKET, PAYSTACK_PUBLIC_KEY: process.env.PAYSTACK_PUBLIC_KEY, PAYSTACK_WEBHOOK_SECRET: process.env.PAYSTACK_WEBHOOK_SECRET, PAYSTACK_SECRET_KEY: process.env.PAYSTACK_SECRET_KEY };

// 3. HTTP Server
const server = http.createServer(async (req, res) => {
  const origin = `http://${req.headers.host || `localhost:${PORT}`}`;
  const parsedUrl = new URL(req.url, origin);
  let pathname = parsedUrl.pathname;

  if (pathname === "/") pathname = "/index.html";
  if (pathname === "/admin") pathname = "/admin.html";
  if (pathname === "/track") pathname = "/track.html";

  // API & Media endpoints
  if (pathname.startsWith("/api/") || pathname.startsWith("/media/")) {
    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers)) {
      if (Array.isArray(v)) {
        for (const val of v) headers.append(k, val);
      } else if (v !== undefined) {
        headers.set(k, v);
      }
    }

    if (!headers.has("oai-authenticated-user-id")) {
      headers.set("oai-authenticated-user-id", "dev-admin-user");
      headers.set("oai-authenticated-user-email", devAdminEmail);
    }
    if (!headers.has("origin")) {
      headers.set("origin", origin);
    }
    if (req.method !== "GET" && req.method !== "HEAD" && !headers.has("x-3pees-request")) {
      headers.set("x-3pees-request", "1");
    }

    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const bodyBuf = Buffer.concat(chunks);

    const webReq = new Request(parsedUrl.href, {
      method: req.method,
      headers,
      body: req.method !== "GET" && req.method !== "HEAD" && bodyBuf.length ? bodyBuf : undefined,
      duplex: "half",
    });

    try {
      const webRes = pathname.startsWith("/api/")
        ? await api(webReq, env, assetsSet)
        : await mediaResponse(webReq, env, pathname.slice(7));

      res.statusCode = webRes.status;
      for (const [k, v] of webRes.headers.entries()) res.setHeader(k, v);
      const arrayBuf = await webRes.arrayBuffer();
      res.end(Buffer.from(arrayBuf));
      return;
    } catch (err) {
      console.error("API error:", err);
      res.statusCode = 500;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ error: err.message || "Internal server error" }));
      return;
    }
  }

  // Static files
  const cleanPath = pathname.replace(/^\/+/, "");
  let filePath = path.normalize(path.join(root, cleanPath));
  if (!filePath.startsWith(root)) {
    res.statusCode = 403;
    res.end("Forbidden");
    return;
  }

  const webpPath = filePath.replace(/\.(jpg|png)$/i, ".webp");
  if (webpPath !== filePath && fs.existsSync(webpPath)) filePath = webpPath;
  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    const ext = path.extname(filePath).toLowerCase();
    res.statusCode = 200;
    res.setHeader("Content-Type", assetTypes[ext] || "application/octet-stream");
    if (ext === ".html") res.setHeader("Cache-Control", "no-cache");
    if (req.method === "HEAD") res.end();
    else fs.createReadStream(filePath).pipe(res);
    return;
  }

  res.statusCode = 404;
  res.setHeader("Content-Type", "text/plain");
  res.end("Not Found");
});

server.listen(PORT, () => {
  console.log(`
=====================================================
  3PeEs Foods Dev Server is Live!
=====================================================

  Storefront:     http://localhost:${PORT}/
  Shop:           http://localhost:${PORT}/shop.html
  Admin Portal:   http://localhost:${PORT}/admin.html
  Order Tracking: http://localhost:${PORT}/track.html

  Database:       .data/store.db (SQLite)
  Media Storage:  .data/media/
  Admin Mode:     ${devAdminEmail} (Authenticated)

  Press Ctrl+C to stop.
=====================================================
`);
});
