import assert from "node:assert/strict";
import fs from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { createHash, createHmac } from "node:crypto";
const schema = fs
  .readdirSync("database")
  .filter((f) => f.endsWith(".sql"))
  .sort()
  .map((f) => fs.readFileSync("database/" + f, "utf8"))
  .join("\n");
const sql = new DatabaseSync(":memory:");
sql.exec(schema);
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
const objects = new Map(),
  BUCKET = {
    async put(k, v) {
      objects.set(k, new Uint8Array(v));
    },
    async get(k) {
      return objects.has(k) ? { body: objects.get(k) } : null;
    },
    async delete(k) {
      objects.delete(k);
    },
  };
const testHash = createHash("sha256")
  .update("admin@example.test")
  .digest("hex");
let code = fs
  .readFileSync("backend/api.js", "utf8")
  .replace(
    /^import \{ OWNER_EMAIL_HASH \}.+;$/m,
    'const OWNER_EMAIL_HASH="' + testHash + '";',
  )
  .replace(
    /^import seed .+;$/m,
    "const seed=" +
      fs.readFileSync("backend/catalogue-seed.json", "utf8") +
      ";",
  );
code = code.replace(
  /^import suppliedSamples .+;$/m,
  "const suppliedSamples=" +
    fs.readFileSync("backend/supplied-samples.json", "utf8") +
    ";",
);
code = code.replace(/^import catalogueBrief .+;$/m, () => "const catalogueBrief=" + fs.readFileSync("backend/catalogue-brief.json", "utf8") + ";");
const { api, mediaResponse } = await import(
  "data:text/javascript;base64," + Buffer.from(code).toString("base64")
);
const env = { DB, BUCKET },
  assets = new Set(fs.readdirSync("images").map(name => "/images/" + name));
function request(
  path,
  { method = "GET", data, auth = "admin", csrf = true, extra = {}, raw } = {},
) {
  const headers = { "Content-Type": "application/json", ...extra };
  if (auth) {
    headers["oai-authenticated-user-id"] =
      auth === "admin" ? "owner-user" : "customer-user";
    headers["oai-authenticated-user-email"] =
      auth === "admin" ? "admin@example.test" : "customer@example.test";
  }
  if (method !== "GET" && csrf) {
    headers.Origin = "https://store.test";
    headers["X-3pees-Request"] = "1";
  }
  return new Request("https://store.test" + path, {
    method,
    headers,
    body: raw ?? (data ? JSON.stringify(data) : undefined),
  });
}
async function call(path, opts = {}, status = 200) {
  const res = await api(request(path, opts), env, assets);
  const b = await res.json();
  assert.equal(res.status, status, JSON.stringify(b));
  return b;
}
await call("/api/admin/products", { auth: null }, 401);
await call("/api/admin/products", { auth: "customer" }, 403);
await call("/api/admin/import", { method: "POST", data: {}, csrf: false }, 403);
assert.equal((await call("/api/session", { auth: "customer" })).admin, false);
assert.equal(sql.prepare("SELECT count(*) AS n FROM products").get().n, 33);
const frozenProducts = (await call("/api/products")).products.filter((p) => p.category === 7);
assert.equal(frozenProducts.length, 5);
assert(frozenProducts.every((p) => !p.catalogueOnly && p.stock === 5));
assert(
  (await call("/api/products")).products.every(
    (p) => !p.catalogueOnly && p.stock === 5,
  ),
);
// Exercise the admin import path in an empty fixture as well as the migrated one.
sql.exec("DELETE FROM products");
await call("/api/admin/import", { method: "POST", data: {} });
assert.equal((await call("/api/products")).products.length, 33);
let ps = (await call("/api/admin/products")).products;
assert.equal(ps.length, 33);
assert(ps.every((p) => p.status === "draft" && p.stock === 0));
await call("/api/admin/import", { method: "POST", data: {} }, 409);
let p = ps.find((p) => p.id === "parboiled-rice-1kg");
const product = {
  ...p,
  status: "published",
  stock: 3,
  original_stock: p.stock,
};
await call("/api/admin/products", { method: "POST", data: product });
p = (await call("/api/products")).products[0];
assert.equal(p.price, 3600);
assert.equal(p.stock, 3);
await call("/api/admin/products", { method: "POST", data: product }, 409);
const orderData = {
  name: "Test Customer",
  email: "buyer@example.test",
  phone: "08012345678",
  address: "Test address",
  area: "Ikeja",
  notes: "No card details",
  items: [{ id: p.id, quantity: 2, price: 3600 }],
};
const key = crypto.randomUUID();
const order = await call(
  "/api/orders",
  {
    method: "POST",
    auth: "customer",
    data: orderData,
    extra: { "Idempotency-Key": key },
  },
  201,
);
assert.equal(order.subtotal, 7200);
assert.equal(order.token.length, 64);
assert.equal((await call("/api/products")).products[0].stock, 1);
const duplicate = await call("/api/orders", {
  method: "POST",
  auth: "customer",
  data: orderData,
  extra: { "Idempotency-Key": key },
});
assert.equal(duplicate.id, order.id);
assert(!duplicate.token);
assert.equal((await call("/api/products")).products[0].stock, 1);
await call(
  "/api/orders",
  {
    method: "POST",
    auth: "customer",
    data: orderData,
    extra: { "Idempotency-Key": crypto.randomUUID() },
  },
  409,
);
const wrongPrice = {
  ...orderData,
  items: [{ id: p.id, quantity: 1, price: 1 }],
};
await call(
  "/api/orders",
  {
    method: "POST",
    auth: "customer",
    data: wrongPrice,
    extra: { "Idempotency-Key": crypto.randomUUID() },
  },
  409,
);
const track = await call("/api/track", {
  method: "POST",
  auth: null,
  data: { id: order.id, token: order.token },
});
assert.equal(track.order.status, "new");
for (const key of [
  "email",
  "phone",
  "address",
  "customer_name",
  "tracking_hash",
])
  assert(!(key in track.order));
await call(
  "/api/track",
  { method: "POST", auth: null, data: { id: order.id, token: "0".repeat(64) } },
  404,
);
await call("/api/orders/mine/" + order.id, { auth: "admin" }, 404);
assert.equal(
  (await call("/api/orders/mine/" + order.id, { auth: "customer" })).order.id,
  order.id,
);
let detail = (await call("/api/admin/orders/" + order.id)).order;
await call(
  "/api/admin/orders/" + order.id,
  { method: "PATCH", data: { ...detail, status: "delivered" } },
  409,
);
await call("/api/admin/orders/" + order.id, {
  method: "PATCH",
  data: {
    ...detail,
    status: "cancelled",
    note: "Cancelled at customer request",
  },
});
assert.equal((await call("/api/products")).products[0].stock, 3);
detail = (await call("/api/admin/orders/" + order.id)).order;
await call(
  "/api/admin/orders/" + order.id,
  { method: "PATCH", data: { ...detail, status: "confirmed" } },
  409,
);
assert.equal((await call("/api/products")).products[0].stock, 3);
await call("/api/admin/products/" + p.id, { method: "DELETE" }, 409);
// Verify a failed multi-line order rolls back both the order and its stock reservations.
const before = sql
  .prepare("SELECT stock FROM products WHERE id=?")
  .get(p.id).stock;
try {
  await DB.batch([
    DB.prepare(
      "INSERT INTO order_items(id,order_id,product_id,name,size,quantity,price) VALUES(?,?,?,?,?,?,?)",
    ).bind(crypto.randomUUID(), order.id, p.id, "Rice", "1kg", 1, 360000),
    DB.prepare(
      "INSERT INTO order_items(id,order_id,product_id,name,size,quantity,price) VALUES(?,?,?,?,?,?,?)",
    ).bind(crypto.randomUUID(), order.id, p.id, "Rice", "1kg", 20, 360000),
  ]);
  assert.fail("batch should fail");
} catch (e) {
  assert(String(e).includes("insufficient_stock"));
}
assert.equal(
  sql.prepare("SELECT stock FROM products WHERE id=?").get(p.id).stock,
  before,
);
const png = new Uint8Array(40);
png.set([137, 80, 78, 71, 13, 10, 26, 10]);
const media = await call("/api/admin/media", {
  method: "POST",
  raw: png,
  extra: {
    "Content-Type": "image/png",
    "X-Filename": "test.png",
    "X-Alt": "Test image",
  },
});
assert.equal(
  (
    await mediaResponse(
      request("/media/" + media.id, { auth: "customer" }),
      env,
      media.id,
    )
  ).status,
  404,
);
assert.equal(
  (await mediaResponse(request("/media/" + media.id), env, media.id)).status,
  200,
);
await call("/api/admin/media/" + media.id, {
  method: "PATCH",
  data: { status: "published", alt: "Product image" },
});
assert.equal(
  (
    await mediaResponse(
      request("/media/" + media.id, { auth: null }),
      env,
      media.id,
    )
  ).status,
  200,
);
assert.equal((await call("/api/media")).media.length, 1);
let editable = (await call("/api/admin/products")).products.find(
  (x) => x.id === p.id,
);
await call("/api/admin/products", {
  method: "POST",
  data: {
    ...editable,
    image: "/media/" + media.id,
    original_stock: editable.stock,
  },
});
await call(
  "/api/admin/media/" + media.id,
  { method: "PATCH", data: { status: "draft", alt: "Test" } },
  409,
);
await call("/api/admin/media/" + media.id, { method: "DELETE" }, 409);
await call(
  "/api/admin/media",
  {
    method: "POST",
    raw: new TextEncoder().encode("<svg><script>bad()</script></svg>"),
    extra: { "Content-Type": "image/svg+xml", "X-Filename": "bad.svg" },
  },
  400,
);
const o2 = await call(
  "/api/orders",
  {
    method: "POST",
    auth: "customer",
    data: { ...orderData, items: [{ id: p.id, quantity: 1, price: 3600 }] },
    extra: { "Idempotency-Key": crypto.randomUUID() },
  },
  201,
);
let d = (await call("/api/admin/orders/" + o2.id)).order;
await call(
  "/api/admin/orders/" + o2.id,
  { method: "PATCH", data: { ...d, payment_status: "paid" } },
  400,
);
await call("/api/admin/orders/" + o2.id, {
  method: "PATCH",
  data: { ...d, status: "confirmed" },
});
d = (await call("/api/admin/orders/" + o2.id)).order;
await call("/api/admin/orders/" + o2.id, {
  method: "PATCH",
  data: { ...d, status: "processing" },
});
d = (await call("/api/admin/orders/" + o2.id)).order;
await call(
  "/api/admin/orders/" + o2.id,
  { method: "PATCH", data: { ...d, status: "dispatched" } },
  400,
);
await call("/api/admin/orders/" + o2.id, {
  method: "PATCH",
  data: {
    ...d,
    status: "dispatched",
    carrier: "Test courier",
    tracking_reference: "TEST-001",
    note: "Your order is on its way.",
  },
});
const shipped = await call("/api/track", {
  method: "POST",
  auth: null,
  data: { id: o2.id, token: o2.token },
});
assert.equal(shipped.order.status, "dispatched");
assert.equal(shipped.order.carrier, "Test courier");
assert(shipped.events.some((e) => e.note === "Your order is on its way."));
console.log(
  "PASS: owner-only access; CSRF; draft import/publication; optimistic edits; authoritative pricing; stock reservations and transactional rollback; idempotency; cancellation/restock; private tracking; order ownership; fulfilment transitions; payment reference validation; image visibility and deletion protections; invalid upload rejection.",
);

const beforeImport = sql
  .prepare("SELECT name,price,stock,status FROM products WHERE id=?")
  .get(p.id);
await call(
  "/api/admin/import-supplied",
  { method: "POST", auth: "customer", data: {} },
  403,
);
const added = await call("/api/admin/import-supplied", {
  method: "POST",
  data: {},
});
assert.equal(added.inserted + added.existing, 33);
assert.equal(added.inserted, 0);
assert.deepEqual(
  sql
    .prepare("SELECT name,price,stock,status FROM products WHERE id=?")
    .get(p.id),
  beforeImport,
);
const repeat = await call("/api/admin/import-supplied", {
  method: "POST",
  data: {},
});
assert.equal(repeat.inserted, 0);
assert.equal(
  sql.prepare("SELECT status FROM products WHERE id='zobo-leaves-150g'").get()
    .status,
  "draft",
);
console.log(
  "PASS: supplied-product import is authorized, repeatable, draft-only and preserves existing catalogue entries.",
);

await call(
  "/api/admin/range-images",
  {
    method: "POST",
    auth: "customer",
    data: { profile_id: "dates", media_id: media.id },
  },
  403,
);
await call("/api/admin/range-images", {
  method: "POST",
  data: { profile_id: "dates", media_id: media.id },
});
let profileImages = (await call("/api/range-images", { auth: null })).images;
assert.equal(profileImages.length, 1);
assert.equal(profileImages[0].profile_id, "dates");
assert.equal(
  sql.prepare("SELECT status FROM products WHERE id='whole-dates-250g'").get().status,
  "draft",
);
await call(
  "/api/admin/media/" + media.id,
  { method: "PATCH", data: { status: "draft", alt: "Test" } },
  409,
);
await call("/api/admin/media/" + media.id, { method: "DELETE" }, 409);
await call("/api/admin/range-images/dates", { method: "DELETE" });
assert.equal(
  (await call("/api/range-images", { auth: null })).images.length,
  0,
);
assert(sql.prepare("SELECT id FROM media WHERE id=?").get(media.id));
console.log(
  "PASS: profile-photo authorization, public visibility, independent product drafts, image-use protections and non-destructive removal.",
);

// Reference checkout, isolated database and simulated gateway. No network or real charges.
Object.assign(env, {PAYSTACK_PUBLIC_KEY: "pk_test_fixture", PAYSTACK_SECRET_KEY: "sk_test_fixture"});
const gatewayOrder = await call("/api/orders", {
  method: "POST", auth: "customer", data: {...orderData, items: [{id:p.id,quantity:1,price:3600}]},
  extra: {"Idempotency-Key":crypto.randomUUID()}
}, 201);
const start = () => call("/api/payments/paystack/initialize", {method:"POST",auth:"customer",data:{id:gatewayOrder.id}});
const charge = await start();
assert.equal(charge.amount, 360000);
assert.equal(charge.public_key, env.PAYSTACK_PUBLIC_KEY);
assert.equal((await start()).reference, charge.reference);
const details = {status:"success", reference:charge.reference, currency:"NGN",amount:charge.amount,customer:{email:charge.email}};
const verifyPath = "/api/payments/paystack/verify?reference=" + charge.reference;
const nativeFetch = globalThis.fetch;
try {
  globalThis.fetch = async () => Response.json({status:true,data:{...details,amount:1}});
  await call(verifyPath,{auth:"customer"},409);
  const body = JSON.stringify({event:"charge.success",data:details});
  const signed = createHmac("sha512",env.PAYSTACK_SECRET_KEY).update(body).digest("hex");
  const webhook = expected => call("/api/payments/paystack/webhook",{
    method:"POST",auth:null,csrf:false,raw:body,extra:{"x-paystack-signature":signed}
  },expected);
  globalThis.fetch = async () => Response.json({status:true,data:details});
  assert.equal((await call(verifyPath,{auth:"customer"})).paid,true);
  await webhook(200);
  await webhook(200);
  assert.equal(sql.prepare("SELECT count(*) AS n FROM order_events WHERE id=?").get("paid:"+gatewayOrder.id).n,1);
} finally { globalThis.fetch = nativeFetch; }
console.log("PASS: Parboiled Rice checkout, kobo amount, retry reference, verification and webhook reconciliation.");

const custom = await call("/api/admin/products", {
  method: "POST",
  data: {
    name: "Test Snack",
    category: 4,
    size: "200g",
    price: 1250,
    stock: 2,
    image: "",
    description: "Test catalogue product",
    ingredients: "",
    storage: "",
    status: "draft",
  },
});
assert(!(await call("/api/products")).products.some((item) => item.id === custom.id));
let customRow = (await call("/api/admin/products")).products.find((item) => item.id === custom.id);
await call("/api/admin/products", {
  method: "POST",
  data: { ...customRow, status: "published", original_stock: customRow.stock },
});
const customPublic = (await call("/api/products")).products.find((item) => item.id === custom.id);
assert.equal(customPublic.price, 1250);
assert.equal(customPublic.stock, 2);
const customOrder = await call("/api/orders", {
  method: "POST",
  auth: "customer",
  data: { ...orderData, items: [{ id: custom.id, quantity: 1, price: 1250 }] },
  extra: { "Idempotency-Key": crypto.randomUUID() },
}, 201);
assert.equal(customOrder.subtotal, 1250);
customRow = (await call("/api/admin/products")).products.find((item) => item.id === custom.id);
await call("/api/admin/products", {
  method: "POST",
  data: { ...customRow, status: "archived", original_stock: customRow.stock },
});
assert(!(await call("/api/products")).products.some((item) => item.id === custom.id));
console.log("PASS: a newly created product stays hidden as a draft, can be sold when published, and disappears when archived.");
