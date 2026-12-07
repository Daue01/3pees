import { OWNER_EMAIL_HASH } from "./auth-config.js";
import seed from "./catalogue-seed.json" with { type: "json" };
import suppliedSamples from "./supplied-samples.json" with { type: "json" };
import catalogueBrief from "./catalogue-brief.json" with { type: "json" };
const now = () => new Date().toISOString(),
  uuid = () => crypto.randomUUID();
const stages = ["new", "confirmed", "processing", "dispatched", "delivered"];
class Problem extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const fail = (s, m) => {
  throw new Problem(s, m);
};
export async function hash(s) {
  return [
    ...new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)),
    ),
  ]
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("");
}
export async function isAdmin(req) {
  const id = req.headers.get("oai-authenticated-user-id"),
    email = req.headers.get("oai-authenticated-user-email");
  return !!(
    id &&
    email &&
    (await hash(email.trim().toLowerCase())) === OWNER_EMAIL_HASH
  );
}
function user(req) {
  const id = req.headers.get("oai-authenticated-user-id");
  if (!id) fail(401, "Sign in to continue.");
  return id;
}
const headers = {
  "Content-Type": "application/json;charset=utf-8",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
};
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers });
async function limitedBody(req, max) {
  const reader = req.body?.getReader();
  if (!reader) return new Uint8Array();
  let size = 0,
    parts = [];
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > max) {
        await reader.cancel();
        fail(413, "File or request is too large.");
      }
      parts.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const out = new Uint8Array(size);
  let i = 0;
  for (const p of parts) {
    out.set(p, i);
    i += p.length;
  }
  return out;
}
async function body(req) {
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    fail(415, "Use a JSON request.");
  try {
    return JSON.parse(new TextDecoder().decode(await limitedBody(req, 40000)));
  } catch (e) {
    if (e instanceof Problem) throw e;
    fail(400, "Invalid request data.");
  }
}
function str(v, max = 200, required = true) {
  if (
    typeof v !== "string" ||
    v.length > max ||
    /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v)
  )
    fail(400, "Please check the text fields.");
  v = v.trim();
  if (required && !v) fail(400, "Please fill in the required fields.");
  return v;
}
function num(v, min, max) {
  if (typeof v !== "number" || !Number.isFinite(v) || v < min || v > max)
    fail(400, "Please check the numeric fields.");
  return v;
}
function integer(v, min, max) {
  num(v, min, max);
  if (!Number.isInteger(v)) fail(400, "Enter a whole number.");
  return v;
}
function currency(v) {
  return Math.round(num(v, 0, 1000000) * 100);
}
const pubProduct = (p) => ({
  ...p,
  price: p.price / 100,
  desc: p.description,
  tag: p.stock === 0 ? "Out of stock" : undefined,
});
const briefProducts = catalogueBrief.families.flatMap(({ variants, ...family }) =>
  variants.map((variant) => ({
    ...family,
    ...variant,
    family: variants[0].id,
    description: family.about.join("\n\n"),
  })),
);
const briefIds = new Set(briefProducts.map(({ id }) => id));
const legacyIds = new Set(catalogueBrief.legacyIds);
const approvedById = new Map(briefProducts.map(product => [product.id, product]));

function bundledProductImage(image, assets) {
  return /^(images|assets)\//.test(image || "") && assets.has("/" + image);
}

function catalogueProducts(rows, assets) {
  const storedById = new Map(rows.map((product) => [product.id, product]));
  const approved = briefProducts.flatMap((brief) => {
    const stored = storedById.get(brief.id);
    if (stored?.status === "archived") return [];
    const published = stored?.status === "published" && stored.price > 0;
    const savedImage = published ? stored.image : "";
    const validSavedImage = bundledProductImage(savedImage, assets)
      || /^\/media\/[a-f0-9-]{36}$/.test(savedImage);
    return [{
      ...brief,
      price: brief.price,
      stock: published ? stored.stock : 0,
      created_at: published ? stored.created_at : null,
      ingredients: published ? stored.ingredients : (brief.ingredients || ""),
      image: validSavedImage
        ? savedImage
        : bundledProductImage(brief.image, assets) ? brief.image : "",
      catalogueOnly: !published,
      desc: brief.lead,
    }];
  });
  const otherPublished = rows
    .filter(({ id, status }) => status === "published" && !briefIds.has(id) && !legacyIds.has(id))
    .map((row) => ({ ...pubProduct(row), pricePending: row.price === 0 }));
  return [...approved, ...otherPublished];
}
function paymentsEnabled() {
  // New orders use manually verified bank transfers, even if old keys remain configured.
  return false;
}
const pubOrder = (o) => ({
  ...o,
  subtotal: o.subtotal / 100,
  delivery: o.delivery / 100,
  tracking_hash: undefined,
});
async function audit(db, actor, action, id) {
  await db
    .prepare(
      "INSERT INTO audit(id,user_id,action,record_id,created_at) VALUES(?,?,?,?,?)",
    )
    .bind(uuid(), actor, action, id, now())
    .run();
}
async function hmacSha512Hex(secret, data) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-512" },
    false,
    ["sign"],
  );
  return [...new Uint8Array(await crypto.subtle.sign("HMAC", key, data))]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}
function secureEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length)
    return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
async function markPaystackPaid(db, order, actor, reference) {
  const t = now();
  await db.batch([
    db.prepare("UPDATE orders SET payment_status='paid',payment_reference=?,updated_at=? WHERE id=? AND payment_provider='paystack' AND payment_status='unpaid'").bind(reference,t,order.id),
    db.prepare("UPDATE payment_attempts SET status='success' WHERE reference=? AND order_id=?").bind(reference,order.id),
    db.prepare("INSERT OR IGNORE INTO order_events(id,order_id,status,note,created_at) VALUES(?,?,?,?,?)").bind("paid:"+order.id,order.id,order.status,"Paystack payment verified.",t),
    db.prepare("INSERT OR IGNORE INTO audit(id,user_id,action,record_id,created_at) VALUES(?,?,?,?,?)").bind("paystack:"+reference,actor,"paystack_payment_verified",order.id,t),
  ]);
  const current = await db
    .prepare("SELECT payment_status FROM orders WHERE id=?")
    .bind(order.id)
    .first();
  return current?.payment_status === "paid";
}
async function rate(db, key, max, seconds = 600) {
  const window = Math.floor(Date.now() / 1000 / seconds);
  const k = await hash(key);
  await db
    .prepare(
      "INSERT INTO rate_limits(key,window,count) VALUES(?,?,1) ON CONFLICT(key,window) DO UPDATE SET count=count+1",
    )
    .bind(k, window)
    .run();
  const r = await db
    .prepare("SELECT count FROM rate_limits WHERE key=? AND window=?")
    .bind(k, window)
    .first();
  if (r.count > max) fail(429, "Too many attempts. Please try again later.");
  await db
    .prepare("DELETE FROM rate_limits WHERE window<?")
    .bind(window - 12)
    .run();
}
async function importSupplied(db, actor, assets) {
  const t = now();
  const result = await db.batch(
    briefProducts.map((p) =>
      db
        .prepare(
          "INSERT OR IGNORE INTO products(id,name,category,size,price,stock,image,description,ingredients,storage,status,created_at,updated_at) VALUES(?,?,?,?,?,0,?,?,?,?,'draft',?,?)",
        )
        .bind(
          p.id,
          p.name,
          p.category,
          p.size,
          currency(p.price),
          bundledProductImage(p.image, assets) ? p.image : "",
          p.description,
          p.ingredients || "",
          p.storage,
          t,
          t,
        ),
    ),
  );
  const inserted = result.reduce((n, r) => n + r.meta.changes, 0);
  await audit(db, actor, "import_approved_catalogue", "approved-product-range");
  return { ok: true, inserted, existing: briefProducts.length - inserted };
}
async function validateImage(db, image, status, assets) {
  if (!image) return;
  if (bundledProductImage(image, assets)) return;
  if (/^\/media\/[a-f0-9-]{36}$/.test(image)) {
    const m = await db
      .prepare("SELECT status FROM media WHERE id=?")
      .bind(image.split("/").pop())
      .first();
    if (!m) fail(400, "Choose an image from the library.");
    if (status === "published" && m.status !== "published")
      fail(400, "Publish the image before publishing this product.");
    return;
  }
  fail(400, "Choose a valid library image.");
}
export async function mediaResponse(req, env, id) {
  if (!/^[a-f0-9-]{36}$/.test(id))
    return new Response("Not found", { status: 404 });
  if (!env.DB || !env.BUCKET)
    return new Response("Storage unavailable", { status: 503 });
  const row = await env.DB.prepare("SELECT * FROM media WHERE id=?")
    .bind(id)
    .first();
  if (!row || (row.status !== "published" && !(await isAdmin(req))))
    return new Response("Not found", { status: 404 });
  const obj = await env.BUCKET.get("images/" + id);
  if (!obj) return new Response("Not found", { status: 404 });
  return new Response(obj.body, {
    headers: {
      "Content-Type": row.mime,
      "Content-Length": String(row.bytes),
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Cache-Control":
        row.status === "published" ? "public,max-age=300" : "private,no-store",
    },
  });
}
export async function api(req, env, assets) {
  try {
    return await route(req, env, assets);
  } catch (e) {
    if (e instanceof Problem) return json({ error: e.message }, e.status);
    console.error("Store API failure", e?.message);
    return json(
      { error: "The operation could not be completed. Refresh and try again." },
      500,
    );
  }
}
async function route(req, env, assets) {
  const url = new URL(req.url),
    path = url.pathname,
    method = req.method,
    admin = await isAdmin(req);
  if (
    !["GET", "HEAD", "OPTIONS"].includes(method) &&
    path !== "/api/payments/paystack/webhook"
  ) {
    if (
      req.headers.get("origin") !== url.origin ||
      req.headers.get("x-3pees-request") !== "1"
    )
      fail(403, "The request could not be verified. Refresh this page.");
  }
  if (path === "/api/session" && method === "GET")
    return json({
      signedIn: !!req.headers.get("oai-authenticated-user-id"),
      admin,
    });
  if (path.startsWith("/api/admin/")) {
    user(req);
    if (!admin)
      fail(403, "This area is restricted to the store administrator.");
  }
  const db = env.DB;
  if (!db) fail(503, "Store database is not connected yet.");
  if (path === "/api/payments/paystack/initialize" && method === "POST") {
    fail(410, "Paystack checkout is no longer available. Please pay by bank transfer using the details at checkout.");
  }
  if (path === "/api/payments/paystack/verify" && method === "GET") {
    const uid = user(req),
      reference = str(url.searchParams.get("reference") || "", 100);
    await rate(db, "paystack-verify:" + uid, 20, 60);
    if (!env.PAYSTACK_SECRET_KEY)
      fail(503, "Online payment is not configured yet.");
    const order = await db
      .prepare(
        "SELECT o.* FROM payment_attempts p JOIN orders o ON o.id=p.order_id WHERE p.reference=? AND p.provider='paystack' AND o.user_id=?",
      )
      .bind(reference, uid)
      .first();
    if (!order) fail(404, "Payment not found for this order.");
    if (order.payment_status === "paid")
      return json({ paid: true, order_id: order.id });
    let verified;
    try {
      const response = await fetch(
        "https://api.paystack.co/transaction/verify/" +
          encodeURIComponent(reference),
        {
          headers: { Authorization: "Bearer " + env.PAYSTACK_SECRET_KEY },
          signal: AbortSignal.timeout(12000),
        },
      );
      verified = await response.json();
      if (!response.ok || !verified.status)
        fail(502, "Paystack could not verify the payment yet. Please retry.");
    } catch (error) {
      if (error instanceof Problem) throw error;
      fail(502, "Paystack is unavailable right now. Please retry verification.");
    }
    const charge = verified.data;
    if (charge.reference !== reference)
      fail(409, "The payment reference did not match this order.");
    if (charge.status !== "success") {
      if (["failed", "abandoned"].includes(charge.status))
        await db.prepare("UPDATE payment_attempts SET status=? WHERE reference=? AND status!='success'").bind(charge.status, reference).run();
      return json({ paid: false, order_id: order.id, status: charge.status });
    }
    if (
      charge.currency !== "NGN" ||
      charge.amount !== order.subtotal ||
      String(charge.customer?.email || "").toLowerCase() !== order.email
    )
      fail(409, "The payment details do not match this order.");
    const paid = await markPaystackPaid(db, order, uid, reference);
    if (!paid) fail(409, "The payment status changed. Refresh your order.");
    return json({ paid: true, order_id: order.id });
  }
  if (path === "/api/payments/paystack/webhook" && method === "POST") {
    if (!env.PAYSTACK_SECRET_KEY) fail(503, "Payment webhook is not configured.");
    const raw = await limitedBody(req, 40000);
    const header = req.headers.get("paystack-signature");
    let valid = false;
    if (env.PAYSTACK_WEBHOOK_SECRET) {
      const fields = (header || "").split(",").map(part => part.trim());
      const times = fields.filter(part => /^t=\d+$/.test(part));
      const time = times[0]?.slice(2);
      if (times.length === 1 && Math.abs(Date.now() / 1000 - Number(time)) <= 300) {
        const prefix = new TextEncoder().encode(time + ".");
        const signed = new Uint8Array(prefix.length + raw.byteLength);
        signed.set(prefix); signed.set(new Uint8Array(raw), prefix.length);
        const expected = await hmacSha512Hex(env.PAYSTACK_WEBHOOK_SECRET, signed);
        valid = fields.some(field => /^v1=whk_[^:]+:[a-f0-9]{128}$/.test(field) && secureEqual(field.split(":")[1], expected));
      }
    } else {
      const expected = await hmacSha512Hex(env.PAYSTACK_SECRET_KEY, raw);
      valid = secureEqual(req.headers.get("x-paystack-signature") || "", expected);
    }
    if (!valid) fail(401, "Payment signature is invalid.");
    let event;
    try {
      event = JSON.parse(new TextDecoder().decode(raw));
    } catch {
      fail(400, "Payment event is invalid.");
    }
    if (event.event !== "charge.success")
      return json({ received: true });
    const charge = event.data,
      reference = str(charge?.reference || "", 100),
      order = await db
        .prepare(
          "SELECT o.* FROM payment_attempts p JOIN orders o ON o.id=p.order_id WHERE p.reference=? AND p.provider='paystack'",
        )
        .bind(reference)
        .first();
    if (!order) return json({ received: true });
    if (
      charge.status !== "success" ||
      charge.currency !== "NGN" ||
      charge.amount !== order.subtotal ||
      String(charge.customer?.email || "").toLowerCase() !== order.email
    )
      return json({ received: true });
    await markPaystackPaid(db, order, "paystack", reference);
    return json({ received: true });
  }
  if (path === "/api/range-images" && method === "GET") {
    const rows = await db
      .prepare(
        "SELECT r.profile_id,r.media_id FROM range_images r JOIN media m ON m.id=r.media_id WHERE m.status='published'",
      )
      .all();
    return json({
      images: rows.results.map((r) => ({
        profile_id: r.profile_id,
        url: "/media/" + r.media_id,
      })),
    });
  }
  if (path === "/api/admin/range-images" && method === "GET") {
    const rows = await db.prepare("SELECT * FROM range_images").all();
    return json({
      images: rows.results.map((r) => ({ ...r, url: "/media/" + r.media_id })),
    });
  }
  if (path === "/api/admin/range-images" && method === "POST") {
    const b = await body(req),
      profile = str(b.profile_id, 80),
      id = str(b.media_id, 80);
    if (!suppliedSamples.some((s) => s.id === profile))
      fail(400, "Choose one of the supplied product profiles.");
    const media = await db
      .prepare("SELECT status FROM media WHERE id=?")
      .bind(id)
      .first();
    if (!media || media.status !== "published")
      fail(400, "Publish the photo before assigning it.");
    await db
      .prepare(
        "INSERT INTO range_images(profile_id,media_id,updated_at) VALUES(?,?,?) ON CONFLICT(profile_id) DO UPDATE SET media_id=excluded.media_id,updated_at=excluded.updated_at",
      )
      .bind(profile, id, now())
      .run();
    await audit(db, user(req), "assign_profile_photo", profile);
    return json({ ok: true });
  }
  if (/^\/api\/admin\/range-images\/[^/]+$/.test(path) && method === "DELETE") {
    const id = path.split("/").pop();
    await db
      .prepare("DELETE FROM range_images WHERE profile_id=?")
      .bind(id)
      .run();
    await audit(db, user(req), "remove_profile_photo", id);
    return json({ ok: true });
  }
  if (path === "/api/media" && method === "GET") {
    const r = await db
      .prepare(
        "SELECT id,alt FROM media WHERE status='published' ORDER BY created_at DESC LIMIT 1000",
      )
      .all();
    return json({
      media: r.results.map((m) => ({
        id: m.id,
        alt: m.alt,
        url: "/media/" + m.id,
      })),
    });
  }
  if (path === "/api/products" && method === "GET") {
    const ids = [...briefIds];
    const { results } = await db
      .prepare(
        `SELECT id,name,category,size,price,stock,image,description,ingredients,storage,status,created_at FROM products
         WHERE id IN (${ids.map(() => "?").join(",")})
            OR id IN (SELECT id FROM products WHERE status='published' ORDER BY created_at,id LIMIT 1000)
         ORDER BY created_at,id`,
      )
      .bind(...ids)
      .all();
    return json({
      products: catalogueProducts(results, assets),
      onlinePayment: paymentsEnabled(env),
    });
  }
  if (path === "/api/admin/products" && method === "GET") {
    const r = await db
      .prepare("SELECT * FROM products ORDER BY created_at DESC LIMIT 1000")
      .all();
    return json({ products: r.results.map(pubProduct) });
  }
  if (path === "/api/admin/import-supplied" && method === "POST")
    return json(await importSupplied(db, user(req), assets));
  if (path === "/api/admin/import" && method === "POST") {
    const count = await db
      .prepare("SELECT count(*) AS n FROM products")
      .first();
    if (count.n) fail(409, "Import is available only for an empty catalogue.");
    return json(await importSupplied(db, user(req), assets));
  }
  if (path === "/api/admin/products" && method === "POST") {
    const b = await body(req),
      id = b.id ? str(b.id, 80) : uuid();
    if (!/^[a-zA-Z0-9-]+$/.test(id)) fail(400, "Invalid product identifier.");
    const status = str(b.status, 12);
    if (!["draft", "published", "archived"].includes(status))
      fail(400, "Invalid product state.");
    const image = str(b.image || "", 150, false);
    await validateImage(db, image, status, assets);
    const values = [
      str(b.name, 120),
      integer(b.category, 0, 7),
      str(b.size, 80),
      currency(b.price),
      integer(b.stock, 0, 1000000),
      image,
      str(b.description || "", 3000, false),
      str(b.ingredients || "", 2000, false),
      str(b.storage || "", 1000, false),
      status,
      now(),
    ];
    if (b.id) {
      const result = await db
        .prepare(
          "UPDATE products SET name=?,category=?,size=?,price=?,stock=?,image=?,description=?,ingredients=?,storage=?,status=?,updated_at=? WHERE id=? AND updated_at=? AND stock=?",
        )
        .bind(
          ...values,
          id,
          str(b.updated_at, 40),
          integer(b.original_stock, 0, 1000000),
        )
        .run();
      if (result.meta.changes !== 1)
        fail(
          409,
          "This product changed while you were editing. Reload it before saving.",
        );
    } else {
      await db
        .prepare(
          "INSERT INTO products(name,category,size,price,stock,image,description,ingredients,storage,status,updated_at,id,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)",
        )
        .bind(...values, id, now())
        .run();
    }
    await audit(db, user(req), "save_product_" + status, id);
    return json({ ok: true, id });
  }
  if (/^\/api\/admin\/products\/[^/]+$/.test(path) && method === "DELETE") {
    const id = path.split("/").pop();
    const used = await db
      .prepare("SELECT id FROM order_items WHERE product_id=? LIMIT 1")
      .bind(id)
      .first();
    if (used)
      fail(409, "This product is referenced by an order. Archive it instead.");
    await db.prepare("DELETE FROM products WHERE id=?").bind(id).run();
    await audit(db, user(req), "delete_product", id);
    return json({ ok: true });
  }
  if (path === "/api/admin/media" && method === "GET") {
    const r = await db
      .prepare("SELECT * FROM media ORDER BY created_at DESC LIMIT 1000")
      .all();
    return json({
      media: r.results.map((m) => ({ ...m, url: "/media/" + m.id })),
    });
  }
  if (path === "/api/admin/media" && method === "POST") {
    if (!env.BUCKET) fail(503, "Image storage is not connected.");
    await rate(db, "upload:" + user(req), 30);
    const bytes = await limitedBody(req, 5 * 1024 * 1024),
      mime = req.headers.get("content-type");
    const jpeg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255,
      png = [137, 80, 78, 71, 13, 10, 26, 10].every((x, i) => bytes[i] === x),
      webp =
        new TextDecoder().decode(bytes.slice(0, 4)) === "RIFF" &&
        new TextDecoder().decode(bytes.slice(8, 12)) === "WEBP";
    if (
      bytes.length < 32 ||
      !(
        (mime === "image/jpeg" && jpeg) ||
        (mime === "image/png" && png) ||
        (mime === "image/webp" && webp)
      )
    )
      fail(400, "Upload a valid JPG, PNG or WebP image.");
    const id = uuid(),
      filename = str(
        decodeURIComponent(req.headers.get("x-filename") || "image"),
        150,
      ),
      alt = str(decodeURIComponent(req.headers.get("x-alt") || ""), 300, false);
    await env.BUCKET.put("images/" + id, bytes, {
      httpMetadata: { contentType: mime },
    });
    try {
      await db
        .prepare(
          "INSERT INTO media(id,filename,mime,bytes,alt,status,created_at) VALUES(?,?,?,?,?,'draft',?)",
        )
        .bind(id, filename, mime, bytes.length, alt, now())
        .run();
    } catch (e) {
      await env.BUCKET.delete("images/" + id);
      throw e;
    }
    await audit(db, user(req), "upload_image", id);
    return json({ ok: true, id, url: "/media/" + id });
  }
  if (/^\/api\/admin\/media\/[a-f0-9-]+$/.test(path)) {
    const id = path.split("/").pop();
    if (method === "PATCH") {
      const b = await body(req),
        status = str(b.status, 12);
      if (!["draft", "published"].includes(status))
        fail(400, "Choose draft or published.");
      if (status === "draft") {
        const profileUse = await db
          .prepare(
            "SELECT profile_id FROM range_images WHERE media_id=? LIMIT 1",
          )
          .bind(id)
          .first();
        if (profileUse)
          fail(
            409,
            "This image is used by a product profile. Remove it from that profile first.",
          );
        const used = await db
          .prepare(
            "SELECT id FROM products WHERE image=? AND status='published' LIMIT 1",
          )
          .bind("/media/" + id)
          .first();
        if (used)
          fail(
            409,
            "This image belongs to a published product. Change that product first.",
          );
      }
      await db
        .prepare("UPDATE media SET status=?,alt=? WHERE id=?")
        .bind(status, str(b.alt || "", 300, false), id)
        .run();
      await audit(db, user(req), "image_" + status, id);
      return json({ ok: true });
    }
    if (method === "DELETE") {
      const profileUse = await db
        .prepare("SELECT profile_id FROM range_images WHERE media_id=? LIMIT 1")
        .bind(id)
        .first();
      if (profileUse)
        fail(
          409,
          "This image is used by a product profile. Remove it from that profile first.",
        );
      const used = await db
        .prepare("SELECT id FROM products WHERE image=? LIMIT 1")
        .bind("/media/" + id)
        .first();
      if (used)
        fail(
          409,
          "This image is used by a product. Remove it from that product before deleting.",
        );
      await db.prepare("DELETE FROM media WHERE id=?").bind(id).run();
      await env.BUCKET.delete("images/" + id);
      await audit(db, user(req), "delete_image", id);
      return json({ ok: true });
    }
  }
  if (path === "/api/orders" && method === "POST") {
    const uid = user(req);
    await rate(db, "order:" + uid, 20);
    const b = await body(req),
      key = str(req.headers.get("idempotency-key") || "", 100);
    if (!/^[a-f0-9-]{36}$/.test(key))
      fail(400, "Refresh checkout before trying again.");
    const requestKey = await hash(uid + ":" + key);
    const previous = await db
      .prepare("SELECT order_id FROM order_requests WHERE key=?")
      .bind(requestKey)
      .first();
    if (previous)
      return json(
        {
          duplicate: true,
          id: previous.order_id,
          onlinePayment: paymentsEnabled(env),
          message:
            "This order was already submitted. Please contact the store if you lost your tracking link.",
        },
        200,
      );
    const name = str(b.name, 100),
      email = str(b.email, 254).toLowerCase(),
      phone = str(b.phone, 20),
      address = str(b.address, 250),
      area = str(b.area, 80),
      notes = str(b.notes || "", 500, false);
    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !/^\+?[0-9 ()-]{7,20}$/.test(phone)
    )
      fail(400, "Check your email address and phone number.");
    if (!Array.isArray(b.items) || !b.items.length || b.items.length > 50)
      fail(400, "Add products to your basket.");
    const seen = new Set(),
      items = [];
    let subtotal = 0;
    for (const i of b.items) {
      const id = str(i.id, 80),
        quantity = integer(i.quantity, 1, 20);
      if (seen.has(id)) fail(400, "Duplicate product in basket.");
      seen.add(id);
      const p = await db
        .prepare("SELECT * FROM products WHERE id=? AND status='published'")
        .bind(id)
        .first();
      const approved = approvedById.get(id);
      if (!p || p.stock < quantity || (!approved && (legacyIds.has(id) || p.price <= 0)))
        fail(
          409,
          "A product is unavailable or has insufficient stock. Please review your basket.",
        );
      if (approved) {
        p.price = currency(approved.price);
        p.name = approved.name;
        p.size = approved.size;
      }
      if (!Number.isFinite(i.price) || Math.round(i.price * 100) !== p.price)
        fail(
          409,
          "A product price changed. Refresh your basket before ordering.",
        );
      items.push({ ...p, quantity });
      subtotal += p.price * quantity;
    }
    const id =
        "3P-" +
        crypto.randomUUID().replaceAll("-", "").slice(0, 12).toUpperCase(),
      token = [...crypto.getRandomValues(new Uint8Array(32))]
        .map((x) => x.toString(16).padStart(2, "0"))
        .join(""),
      t = now();
    const statements = [
      db
        .prepare(
          "INSERT INTO orders(id,user_id,tracking_hash,customer_name,email,phone,address,area,notes,subtotal,payment_provider,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,'bank_transfer',?,?)",
        )
        .bind(
          id,
          uid,
          await hash(token),
          name,
          email,
          phone,
          address,
          area,
          notes,
          subtotal,
          t,
          t,
        ),
      ...items.map((p) =>
        db
          .prepare(
            "INSERT INTO order_items(id,order_id,product_id,name,size,quantity,price) VALUES(?,?,?,?,?,?,?)",
          )
          .bind(uuid(), id, p.id, p.name, p.size, p.quantity, p.price),
      ),
      db
        .prepare(
          "INSERT INTO order_events(id,order_id,status,note,created_at) VALUES(?,?,?,?,?)",
        )
        .bind(
          uuid(),
          id,
          "new",
          "Order request received. Bank transfers, delivery and fulfilment await manual confirmation by the store.",
          t,
        ),
      db
        .prepare("INSERT INTO order_requests(key,order_id) VALUES(?,?)")
        .bind(requestKey, id),
    ];
    try {
      await db.batch(statements);
    } catch (e) {
      if (String(e.message).includes("insufficient_stock"))
        fail(
          409,
          "Stock changed while you were ordering. Please review your basket.",
        );
      if (String(e.message).includes("UNIQUE"))
        fail(
          409,
          "This order may already have been submitted. Check your orders before retrying.",
        );
      throw e;
    }
    return json(
      {
        id,
        token,
        onlinePayment: paymentsEnabled(env),
        subtotal: subtotal / 100,
        status: "new",
        payment_status: "unpaid",
      },
      201,
    );
  }
  if (/^\/api\/orders\/mine\/[^/]+$/.test(path) && method === "GET") {
    const uid = user(req),
      id = path.split("/").pop();
    const o = await db
      .prepare(
        "SELECT id,status,payment_status,subtotal,delivery,carrier,tracking_reference,created_at,updated_at FROM orders WHERE id=? AND user_id=?",
      )
      .bind(id, uid)
      .first();
    if (!o) fail(404, "Order not found.");
    const e = await db
      .prepare(
        "SELECT status,note,created_at FROM order_events WHERE order_id=? ORDER BY created_at,id",
      )
      .bind(id)
      .all();
    return json({ order: pubOrder(o), events: e.results });
  }
  if (path === "/api/orders/mine" && method === "GET") {
    const uid = user(req);
    const r = await db
      .prepare(
        "SELECT id,status,payment_status,subtotal,delivery,created_at FROM orders WHERE user_id=? ORDER BY created_at DESC LIMIT 100",
      )
      .bind(uid)
      .all();
    return json({ orders: r.results.map(pubOrder) });
  }
  if (path === "/api/track" && method === "POST") {
    const b = await body(req);
    await rate(
      db,
      "track:" +
        (req.headers.get("oai-authenticated-user-id") ||
          req.headers.get("cf-connecting-ip") ||
          "anonymous"),
      40,
    );
    const id = str(b.id, 50).toUpperCase(),
      token = str(b.token, 100);
    if (!/^[a-f0-9]{64}$/.test(token))
      fail(404, "We could not find an order with those tracking details.");
    const o = await db
      .prepare("SELECT * FROM orders WHERE id=? AND tracking_hash=?")
      .bind(id, await hash(token))
      .first();
    if (!o)
      fail(404, "We could not find an order with those tracking details.");
    const events = await db
      .prepare(
        "SELECT status,note,created_at FROM order_events WHERE order_id=? ORDER BY created_at,id",
      )
      .bind(id)
      .all();
    return json({
      order: {
        id: o.id,
        status: o.status,
        payment_status: o.payment_status,
        subtotal: o.subtotal / 100,
        delivery: o.delivery / 100,
        carrier: o.carrier,
        tracking_reference: o.tracking_reference,
        created_at: o.created_at,
        updated_at: o.updated_at,
      },
      events: events.results,
    });
  }
  if (path === "/api/admin/orders" && method === "GET") {
    const status = url.searchParams.get("status") || "";
    if (status && !stages.concat("cancelled").includes(status))
      fail(400, "Invalid order filter.");
    const r = await db
      .prepare(
        "SELECT * FROM orders " +
          (status ? "WHERE status=? " : "") +
          "ORDER BY created_at DESC LIMIT 200",
      )
      .bind(...(status ? [status] : []))
      .all();
    return json({ orders: r.results.map(pubOrder) });
  }
  if (/^\/api\/admin\/orders\/[^/]+\/receipt$/.test(path) && method === "POST") {
    const id = path.split("/").at(-2);
    const order = await db.prepare("SELECT * FROM orders WHERE id=?").bind(id).first();
    if (!order) fail(404, "Order not found.");
    if (order.payment_status !== "paid" || order.status === "new" || order.status === "cancelled")
      fail(409, "Confirm the order and its full payment before generating a receipt.");
    const existing = await db.prepare("SELECT snapshot FROM order_receipts WHERE order_id=?").bind(id).first();
    if (existing) return json({ receipt: JSON.parse(existing.snapshot) });
    const items = await db.prepare("SELECT name,size,quantity,price FROM order_items WHERE order_id=? ORDER BY id").bind(id).all();
    const issuedAt = now();
    const receipt = {
      number: "R-" + id,
      order_id: id,
      issued_at: issuedAt,
      customer_name: order.customer_name,
      email: order.email,
      address: order.address,
      area: order.area,
      payment_reference: order.payment_reference,
      payment_method: order.payment_provider === "paystack" ? "Paystack" : "Bank transfer / manually verified",
      subtotal: order.subtotal / 100,
      delivery: order.delivery / 100,
      total: (order.subtotal + order.delivery) / 100,
      items: items.results.map(item => ({ ...item, price: item.price / 100 })),
    };
    await db.batch([
      db.prepare("INSERT OR IGNORE INTO order_receipts(order_id,receipt_number,snapshot,created_by,created_at) VALUES(?,?,?,?,?)")
        .bind(id, receipt.number, JSON.stringify(receipt), user(req), issuedAt),
      db.prepare("INSERT OR IGNORE INTO audit(id,user_id,action,record_id,created_at) VALUES(?,?,?,?,?)")
        .bind("receipt:" + id, user(req), "generate_receipt", id, issuedAt),
    ]);
    const saved = await db.prepare("SELECT snapshot FROM order_receipts WHERE order_id=?").bind(id).first();
    return json({ receipt: JSON.parse(saved.snapshot) });
  }
  if (/^\/api\/admin\/orders\/[^/]+$/.test(path)) {
    const id = path.split("/").pop(),
      o = await db.prepare("SELECT * FROM orders WHERE id=?").bind(id).first();
    if (!o) fail(404, "Order not found.");
    if (method === "GET") {
      const [items, events] = await Promise.all([
        db.prepare("SELECT * FROM order_items WHERE order_id=?").bind(id).all(),
        db
          .prepare(
            "SELECT * FROM order_events WHERE order_id=? ORDER BY created_at,id",
          )
          .bind(id)
          .all(),
      ]);
      return json({
        order: pubOrder(o),
        items: items.results.map((i) => ({ ...i, price: i.price / 100 })),
        events: events.results,
      });
    }
    if (method === "PATCH") {
      const b = await body(req),
        status = str(b.status, 20),
        payment = str(b.payment_status, 10),
        t = now();
      if (
        !stages.concat("cancelled").includes(status) ||
        !["paid", "unpaid"].includes(payment)
      )
        fail(400, "Invalid order state.");
      const currentIndex = stages.indexOf(o.status),
        nextIndex = stages.indexOf(status);
      if (
        status !== o.status &&
        !(
          (status === "cancelled" && currentIndex >= 0 && currentIndex <= 2) ||
          (nextIndex === currentIndex + 1 && o.status !== "cancelled")
        )
      )
        fail(
          409,
          "Choose the next fulfilment step, or cancel before dispatch.",
        );
      if (o.payment_provider === "paystack" && (payment !== o.payment_status || (b.payment_reference && b.payment_reference !== o.payment_reference)))
        fail(409, "Paystack confirms this payment automatically.");
      if (o.payment_status === "paid" && payment === "unpaid")
        fail(409, "Paid orders cannot be reset to unpaid here.");
      if (o.status === "cancelled" && payment === "paid")
        fail(409, "Cancelled orders cannot be marked paid.");
      const reference = str(
        b.payment_reference || o.payment_reference,
        150,
        false,
      );
      if (payment === "paid" && !reference)
        fail(400, "Enter a payment reference before recording payment.");
      if (o.payment_status === "paid" && reference !== o.payment_reference)
        fail(409, "A confirmed payment reference cannot be changed.");
      if (status === "cancelled" && o.payment_status === "paid")
        fail(
          409,
          "This order is marked paid. Arrange and record a refund outside this system before cancellation.",
        );
      const delivery = currency(b.delivery ?? o.delivery / 100);
      if (delivery !== o.delivery && o.payment_status === "paid")
        fail(409, "A paid order’s delivery charge cannot be changed.");
      const carrier = str(b.carrier || "", 100, false),
        tracking = str(b.tracking_reference || "", 150, false),
        note = str(b.note || "", 500, false);
      if (status === "dispatched" && (!carrier || !tracking))
        fail(400, "Enter the carrier and tracking reference before dispatch.");
      const result = await db.batch([
        db
          .prepare(
            "UPDATE orders SET status=?,payment_status=?,payment_reference=?,delivery=?,carrier=?,tracking_reference=?,updated_at=? WHERE id=? AND updated_at=?",
          )
          .bind(
            status,
            payment,
            reference,
            delivery,
            carrier,
            tracking,
            t,
            id,
            str(b.updated_at, 40),
          ),
        db
          .prepare(
            "INSERT INTO order_events(id,order_id,status,note,created_at) SELECT ?,?,?,?,? WHERE EXISTS(SELECT 1 FROM orders WHERE id=? AND updated_at=?)",
          )
          .bind(
            uuid(),
            id,
            status,
            note ||
              (status !== o.status
                ? "Order status updated."
                : payment !== o.payment_status
                  ? "Payment recorded by the store."
                  : "Order details updated."),
            t,
            id,
            t,
          ),
      ]);
      if (result[0].meta.changes !== 1)
        fail(409, "This order was updated elsewhere. Reload it.");
      await audit(db, user(req), "update_order_" + status, id);
      return json({ ok: true });
    }
  }
  fail(404, "This endpoint does not exist.");
}
