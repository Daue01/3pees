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
function user(env) {
  if (!env.userId) fail(401, "Sign in to continue.");
  return env.userId;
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
function orderText(v, label, max) {
  if (typeof v !== "string") fail(400, `Please check your ${label}.`);
  if (!v.trim()) fail(400, `Please enter your ${label}.`);
  return str(v, max);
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
const pubProduct = (p) => {
  const details = p.details && typeof p.details === "object" ? p.details : {};
  const paragraphs = String(p.description || "")
    .split(/\n{2,}/)
    .map((s) => s.trim())
    .filter(Boolean);
  return {
    ...details,
    id: p.id,
    name: p.name,
    category: p.category,
    size: p.size,
    price: p.price / 100,
    stock: p.stock,
    image: p.image,
    description: p.description,
    desc: p.description,
    lead: p.lead || paragraphs[0] || p.description,
    about: paragraphs.length
      ? paragraphs
      : (Array.isArray(details.about) ? details.about : []),
    ingredients: p.ingredients,
    storage: p.storage,
    status: p.status,
    family: p.family || p.id,
    ...(p.case_pack ? { casePack: p.case_pack } : {}),
    tag: p.stock === 0 ? "Out of stock" : undefined,
    created_at: p.created_at,
    updated_at: p.updated_at,
  };
};
const pubRecipe = (r) => ({
  id: r.id,
  title: r.title,
  image: r.image,
  imageAlt: r.image_alt,
  meta: r.meta,
  intro: r.intro,
  ingredients: r.ingredients || [],
  steps: r.steps || [],
  productIds: r.product_ids || [],
  ...(r.reference_name && r.reference_url
    ? { reference: { name: r.reference_name, url: r.reference_url } }
    : {}),
});
function recipeLines(value, label, maxItems, maxLength, minItems = 1) {
  if (!Array.isArray(value) || value.length > maxItems || value.length < minItems)
    fail(400, minItems ? `Add between ${minItems} and ${maxItems} ${label}.` : `Add up to ${maxItems} ${label}.`);
  return value.map((line) => str(line, maxLength));
}
async function supabaseAdminRequest(env, path, options = {}) {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY)
    fail(503, "Set the Supabase service role key to invite or manage staff.");
  const response = await fetch(env.SUPABASE_URL.replace(/\/+$/, "") + "/auth/v1/" + path, {
    ...options,
    headers: {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: "Bearer " + env.SUPABASE_SERVICE_ROLE_KEY,
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
    signal: AbortSignal.timeout(10000),
  });
  let result = null;
  try { result = await response.json(); } catch {}
  if (!response.ok) {
    const message = result?.msg || result?.message || result?.error_description || result?.error;
    fail(response.status === 429 ? 429 : 400, message || "Supabase could not complete the staff invitation.");
  }
  return result;
}
const briefProducts = catalogueBrief.families.flatMap(({ variants, ...family }) =>
  variants.map((variant) => {
    const details = {};
    for (const key of ["directions", "uses", "usesTitle", "related", "origin", "preparation"]) {
      const value = variant[key] ?? family[key];
      if (value !== undefined && value !== "" && !(Array.isArray(value) && value.length === 0)) {
        details[key] = value;
      }
    }
    return {
      ...family,
      ...variant,
      family: variants[0].id,
      lead: family.lead || "",
      case_pack: variant.casePack ?? family.casePack ?? null,
      details,
      description: family.about.join("\n\n"),
    };
  }),
);

function bundledProductImage(image, assets) {
  return /^(images|assets)\//.test(image || "") && assets.has("/" + image);
}
function paymentsEnabled(env) {
  return /^sk_(test|live)_[a-zA-Z0-9_]+$/.test(env.PAYSTACK_SECRET_KEY || "");
}
function htmlText(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}
const DEFAULT_ORDER_NOTIFICATION_EMAIL = "info@3peesfoods.com.ng";
async function orderNotificationEmail(db, env) {
  if (env.ORDER_NOTIFICATION_EMAIL) return env.ORDER_NOTIFICATION_EMAIL;
  const row = await db.prepare("SELECT order_notification_email FROM threepees.site_settings WHERE id='main'").first();
  return row?.order_notification_email || DEFAULT_ORDER_NOTIFICATION_EMAIL;
}
function emailLayout(subject, content, preview = subject) {
  return `<div style="background:#f3f5f2;padding:32px 12px;font-family:Arial,sans-serif;color:#202924">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0">${htmlText(preview)}</div>
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:640px;margin:0 auto;background:#fff;border:1px solid #e4e9e4;border-radius:14px;overflow:hidden">
      <tr><td style="padding:24px 30px;background:#203d30;color:#fff">
        <div style="font-size:23px;font-weight:700;letter-spacing:-.4px">3Pees Store</div>
        <div style="margin-top:5px;color:#d4e4d8;font-size:11px;letter-spacing:1.6px;text-transform:uppercase">Good food. Made easy.</div>
      </td></tr>
      <tr><td style="padding:28px 30px;line-height:1.65;font-size:15px">
        <h1 style="margin:0 0 18px;font-size:23px;line-height:1.25;color:#203d30">${htmlText(subject)}</h1>
        ${content}
      </td></tr>
      <tr><td style="padding:18px 30px;background:#f7f8f6;border-top:1px solid #e8ece8;color:#66716a;font-size:12px;line-height:1.6">
        This is an automated message from 3Pees Store. Please do not reply to this email.<br>
        <a href="mailto:info@3peesfoods.com.ng" style="color:#203d30">info@3peesfoods.com.ng</a> · Lagos, Nigeria
      </td></tr>
    </table>
  </div>`;
}
function emailTextHtml(text) {
  return String(text).trim().split(/\n{2,}/).filter(Boolean).map(paragraph =>
    `<p style="margin:0 0 16px;white-space:pre-wrap">${htmlText(paragraph)}</p>`
  ).join("");
}
function formatNaira(value) {
  return "₦" + Number(value || 0).toLocaleString("en-NG", { maximumFractionDigits: 2 });
}
function salesReportEmail(report) {
  const current = report.monthly.at(-1);
  const monthLabel = new Intl.DateTimeFormat("en-NG", {
    month: "long", year: "numeric", timeZone: "UTC",
  }).format(new Date(report.month + "-01T00:00:00Z"));
  const totalCollected = current.sales + current.delivery;
  const productsText = report.products.length
    ? report.products.map((item, index) => `${index + 1}. ${item.name} (${item.size}) — ${item.units} sold · ${formatNaira(item.sales)}`).join("\n")
    : "No paid product sales recorded.";
  const dailyText = report.daily.length
    ? report.daily.map(day => `${day.period}: ${day.orders} paid orders · ${formatNaira(day.sales)} product sales`).join("\n")
    : "No paid orders recorded.";
  const text = `Monthly sales report · ${monthLabel}\n\nProduct sales: ${formatNaira(current.sales)}\nDelivery collected: ${formatNaira(current.delivery)}\nTotal collected: ${formatNaira(totalCollected)}\nPaid orders: ${current.orders}\nUnits sold: ${current.units}\nAverage product order value: ${formatNaira(current.orders ? current.sales / current.orders : 0)}\n\nTop products\n${productsText}\n\nDaily performance\n${dailyText}\n\nSales include paid, non-cancelled orders and exclude delivery from product sales. All dates use Africa/Lagos.`;
  const productRows = report.products.length
    ? report.products.map((item, index) => `<tr>
        <td style="padding:10px;border-bottom:1px solid #e8ece8;color:#68736b">${index + 1}</td>
        <td style="padding:10px;border-bottom:1px solid #e8ece8"><b>${htmlText(item.name)}</b><br><span style="color:#68736b;font-size:12px">${htmlText(item.size)} · ${item.units} sold</span></td>
        <td style="padding:10px;border-bottom:1px solid #e8ece8;text-align:right;white-space:nowrap">${htmlText(formatNaira(item.sales))}</td>
      </tr>`).join("")
    : '<tr><td colspan="3" style="padding:12px;color:#68736b">No paid product sales recorded.</td></tr>';
  const dailyRows = report.daily.length
    ? report.daily.map(day => `<tr><td style="padding:8px 10px;border-bottom:1px solid #e8ece8">${htmlText(day.period)}</td><td style="padding:8px 10px;border-bottom:1px solid #e8ece8;text-align:right">${day.orders}</td><td style="padding:8px 10px;border-bottom:1px solid #e8ece8;text-align:right">${htmlText(formatNaira(day.sales))}</td></tr>`).join("")
    : '<tr><td colspan="3" style="padding:12px;color:#68736b">No paid orders recorded.</td></tr>';
  const html = `<p style="margin:0 0 20px;color:#56635a">Your store performance for <b>${htmlText(monthLabel)}</b>, grouped by order date in Africa/Lagos.</p>
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 24px;border-collapse:separate;border-spacing:8px">
      <tr><td style="padding:14px;background:#f2f6f1;border-radius:8px"><small>PRODUCT SALES</small><br><b>${htmlText(formatNaira(current.sales))}</b></td><td style="padding:14px;background:#f2f6f1;border-radius:8px"><small>PAID ORDERS</small><br><b>${current.orders}</b></td></tr>
      <tr><td style="padding:14px;background:#f2f6f1;border-radius:8px"><small>DELIVERY COLLECTED</small><br><b>${htmlText(formatNaira(current.delivery))}</b></td><td style="padding:14px;background:#f2f6f1;border-radius:8px"><small>TOTAL COLLECTED</small><br><b>${htmlText(formatNaira(totalCollected))}</b></td></tr>
      <tr><td colspan="2" style="padding:14px;background:#f2f6f1;border-radius:8px"><small>UNITS SOLD · AVERAGE PRODUCT ORDER</small><br><b>${current.units} units · ${htmlText(formatNaira(current.orders ? current.sales / current.orders : 0))}</b></td></tr>
    </table>
    <h2 style="margin:24px 0 8px;font-size:17px;color:#203d30">Top products</h2>
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border-collapse:collapse"><tbody>${productRows}</tbody></table>
    <h2 style="margin:24px 0 8px;font-size:17px;color:#203d30">Daily performance</h2>
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border-collapse:collapse;font-size:13px">
      <thead><tr style="color:#68736b;text-align:left"><th style="padding:8px 10px">Date</th><th style="padding:8px 10px;text-align:right">Orders</th><th style="padding:8px 10px;text-align:right">Product sales</th></tr></thead>
      <tbody>${dailyRows}</tbody>
    </table>
    <p style="margin:20px 0 0;color:#68736b;font-size:12px">Sales include paid, non-cancelled orders. Product sales exclude delivery.</p>`;
  return { text, html };
}
async function sendStoreEmail(env, { to, subject, text, html, replyTo }) {
  if (!env.RESEND_API_KEY || !env.RESEND_FROM_EMAIL || !to) return false;
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: "Bearer " + env.RESEND_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: env.RESEND_FROM_EMAIL,
        to: [to],
        subject,
        text,
        html: emailLayout(subject, html || emailTextHtml(text), text.slice(0, 180)),
        ...(replyTo ? { reply_to: replyTo } : {}),
      }),
      signal: AbortSignal.timeout(3500),
    });
    if (!response.ok) console.warn("Resend email delivery failed", response.status);
    return response.ok;
  } catch (error) {
    console.warn("Resend email delivery failed", error?.name || "network error");
    return false;
  }
}
const pubOrder = (o) => ({
  ...o,
  subtotal: o.subtotal / 100,
  delivery: o.delivery / 100,
  tracking_hash: undefined,
});
function settingArray(value) {
  if (Array.isArray(value)) return value;
  if (typeof value === "string") {
    try { const parsed = JSON.parse(value); return Array.isArray(parsed) ? parsed : []; }
    catch { return []; }
  }
  return [];
}
async function storefrontSettings(db) {
  const row = await db.prepare("SELECT announcements_enabled,announcements,delivery_areas,opening_hours,pickup_instructions FROM threepees.site_settings WHERE id='main'").first();
  return {
    announcementsEnabled: row?.announcements_enabled === true,
    announcements: settingArray(row?.announcements),
    deliveryAreas: settingArray(row?.delivery_areas),
    openingHours: settingArray(row?.opening_hours),
    pickupInstructions: row?.pickup_instructions || "",
  };
}
function lagosMonth() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Lagos", year: "numeric", month: "2-digit",
  }).formatToParts(new Date());
  return parts.find(p => p.type === "year").value + "-" + parts.find(p => p.type === "month").value;
}
function shiftMonth(month, offset) {
  const [year, index] = month.split("-").map(Number);
  const d = new Date(Date.UTC(year, index - 1 + offset, 1));
  return d.toISOString().slice(0, 7);
}
function lagosMonthStart(month) {
  const [year, index] = month.split("-").map(Number);
  return new Date(Date.UTC(year, index - 1, 1) - 3600000).toISOString();
}
async function salesReport(db, month) {
  const start = lagosMonthStart(month);
  const end = lagosMonthStart(shiftMonth(month, 1));
  const first = lagosMonthStart(shiftMonth(month, -11));
  const paid = "o.payment_status='paid' AND o.status <> 'cancelled'";
  const [history, daily, products, unitHistory] = await Promise.all([
    db.prepare(`SELECT to_char(o.created_at AT TIME ZONE 'Africa/Lagos','YYYY-MM') AS period,
      COUNT(*) AS orders, SUM(o.subtotal) AS sales, SUM(o.delivery) AS delivery
      FROM threepees.orders o WHERE ${paid} AND o.created_at >= $1 AND o.created_at < $2
      GROUP BY 1 ORDER BY 1`).bind(first, end).all(),
    db.prepare(`SELECT to_char(o.created_at AT TIME ZONE 'Africa/Lagos','YYYY-MM-DD') AS period,
      COUNT(*) AS orders, SUM(o.subtotal) AS sales, SUM(o.delivery) AS delivery
      FROM threepees.orders o WHERE ${paid} AND o.created_at >= $1 AND o.created_at < $2
      GROUP BY 1 ORDER BY 1`).bind(start, end).all(),
    db.prepare(`SELECT i.product_id, i.name, i.size, SUM(i.quantity) AS units,
      SUM(i.price * i.quantity) AS sales
      FROM threepees.order_items i JOIN threepees.orders o ON o.id=i.order_id
      WHERE ${paid} AND o.created_at >= $1 AND o.created_at < $2
      GROUP BY i.product_id, i.name, i.size ORDER BY sales DESC, units DESC, i.name`).bind(start, end).all(),
    db.prepare(`SELECT to_char(o.created_at AT TIME ZONE 'Africa/Lagos','YYYY-MM') AS period,
      SUM(i.quantity) AS units FROM threepees.order_items i JOIN threepees.orders o ON o.id=i.order_id
      WHERE ${paid} AND o.created_at >= $1 AND o.created_at < $2 GROUP BY 1`).bind(first, end).all(),
  ]);
  const bucket = row => ({
    period: row.period, orders: Number(row.orders), sales: Number(row.sales) / 100,
    delivery: Number(row.delivery) / 100,
  });
  const months = Array.from({ length: 12 }, (_, i) => shiftMonth(month, i - 11));
  const historyMap = new Map(history.results.map(row => [row.period, bucket(row)]));
  const unitsMap = new Map(unitHistory.results.map(row => [row.period, Number(row.units)]));
  const monthly = months.map(period => ({
    ...(historyMap.get(period) || { period, orders: 0, sales: 0, delivery: 0 }),
    units: unitsMap.get(period) || 0,
  }));
  const ranked = products.results.map(row => ({
    id: row.product_id, name: row.name, size: row.size, units: Number(row.units), sales: Number(row.sales) / 100,
  }));
  return {
    month, timezone: "Africa/Lagos", monthly, daily: daily.results.map(bucket),
    units: ranked.reduce((sum, row) => sum + row.units, 0), products: ranked.slice(0, 8),
  };
}
async function audit(db, actor, action, id) {
  await db
    .prepare(
      "INSERT INTO threepees.audit(id,user_id,action,record_id,created_at) VALUES($1,$2,$3,$4,$5)",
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
async function markPaystackPaid(db, order, actor, reference, env) {
  const t = now();
  // A cancelled order has already released stock. Flag late charges for reconciliation.
  const updated = await db.prepare(
    `WITH paid AS (
       UPDATE threepees.orders SET payment_status='paid',payment_reference=$1,updated_at=$2
       WHERE id=$3 AND payment_provider='paystack' AND payment_status='unpaid'
         AND status!='cancelled'
       RETURNING id,status
     ), event AS (
       INSERT INTO threepees.order_events(id,order_id,status,note,created_at)
       SELECT $4,id,status,'Paystack payment verified.',$5 FROM paid
     ), logged AS (
       INSERT INTO threepees.audit(id,user_id,action,record_id,created_at)
       SELECT $6,$7,'paystack_payment_verified',id,$8 FROM paid
     )
     UPDATE threepees.payment_attempts SET status='success' WHERE reference=$9 AND order_id IN (SELECT id FROM paid)`
  ).bind(reference, t, order.id, "paid:" + order.id, t, "paystack:" + reference, actor, t, reference).run();
  if (updated.meta.changes) {
    await sendStoreEmail(env, {
      to: order.email,
      subject: `Payment confirmed for order ${order.id}`,
      text: `Hello ${order.customer_name || "there"},\n\nYour payment for order ${order.id} has been confirmed. We’ll send another update when your order is ready for fulfilment.\n\nThank you for choosing 3Pees Foods.`,
    });
    return true;
  }
  const current = await db.prepare("SELECT payment_status,payment_reference,status FROM threepees.orders WHERE id=$1").bind(order.id).first();
  if (current?.status === "cancelled" || (current?.payment_status === "paid" && current.payment_reference !== reference)) {
    await db.prepare("UPDATE threepees.payment_attempts SET status='refund_required' WHERE reference=$1").bind(reference).run();
    await db.prepare("INSERT INTO threepees.order_events(id,order_id,status,note,created_at) VALUES($1,$2,$3,'Additional payment received. Contact the store for a refund.',$4) ON CONFLICT DO NOTHING")
      .bind("refund:" + reference, order.id, current.status, t).run();
  }
  return current?.payment_status === "paid";
}
async function rate(db, key, max, seconds = 600) {
  const window = Math.floor(Date.now() / 1000 / seconds) * seconds;
  const k = await hash(key);
  await db
    .prepare(
      "INSERT INTO threepees.rate_limits(key,period,count) VALUES($1,$2,1) ON CONFLICT(key,period) DO UPDATE SET count=rate_limits.count+1",
    )
    .bind(k, window)
    .run();
  const r = await db
    .prepare("SELECT count FROM threepees.rate_limits WHERE key=$1 AND period=$2")
    .bind(k, window)
    .first();
  if (r.count > max) fail(429, "Too many attempts. Please try again later.");
  await db
    .prepare("DELETE FROM threepees.rate_limits WHERE period<$1")
    .bind(window - 7200)
    .run();
}
async function importSupplied(db, actor, assets) {
  const t = now();
  const result = await db.batch(
    briefProducts.map((p) =>
      db
        .prepare(
          "INSERT INTO threepees.products(id,name,category,size,price,stock,image,description,ingredients,storage,family,lead,case_pack,details,status,created_at,updated_at) VALUES($1,$2,$3,$4,$5,0,$6,$7,$8,$9,$10,$11,$12,$13::jsonb,'draft',$14,$15) ON CONFLICT DO NOTHING",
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
          p.family || p.id,
          p.lead || "",
          p.case_pack ?? null,
          JSON.stringify(p.details || {}),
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
      .prepare("SELECT status FROM threepees.media WHERE id=$1")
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
  if (!env.DB)
    return new Response("Storage unavailable", { status: 503 });
  const row = await env.DB.prepare("SELECT * FROM threepees.media WHERE id=$1")
    .bind(id)
    .first();
  if (!row || (row.status !== "published" && !env.admin))
    return new Response("Not found", { status: 404 });
  return new Response(row.content, {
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
    if (e instanceof Problem) {
      const checkout = req.method === "POST" && new URL(req.url).pathname === "/api/orders";
      return json({ error: e.message, ...(checkout ? { checkout_revision: 10 } : {}) }, e.status);
    }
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
    admin = env.admin;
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
      signedIn: !!admin,
      admin,
      owner: !!env.owner,
    });
  if (path.startsWith("/api/admin/")) {
    user(env);
    if (!admin)
      fail(403, "This page requires the store owner or an active staff account. Sign in with an authorized account.");
    if (path.startsWith("/api/admin/staff") && !env.owner)
      fail(403, "Only the store owner can manage staff accounts.");
  }
  const db = env.DB;
  if (!db) fail(503, "Store database is not connected yet.");
  if (path === "/api/contact" && method === "POST") {
    const b = await body(req);
    const name = str(b.name, 100), email = str(b.email, 254).toLowerCase();
    const topic = str(b.topic, 100), message = str(b.message, 2000);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail(400, "Enter a valid email address.");
    const sent = await sendStoreEmail(env, {
      to: await orderNotificationEmail(db, env),
      subject: "3Pees enquiry: " + topic,
      text: `Name: ${name}\nEmail: ${email}\nTopic: ${topic}\n\n${message}`,
      replyTo: email,
    });
    if (!sent) fail(503, "Email is currently unavailable. Please contact us on WhatsApp.");
    return json({ ok: true });
  }
  if (path === "/api/storefront-settings" && method === "GET") {
    return json(await storefrontSettings(db));
  }
  if (path === "/api/admin/site-settings" && method === "GET") {
    return json({
      ...await storefrontSettings(db),
      emailNotifications: {
        configured: !!(env.RESEND_API_KEY && env.RESEND_FROM_EMAIL),
        recipient: await orderNotificationEmail(db, env),
      },
    });
  }
  if (path === "/api/admin/overview" && method === "GET") {
    const totals = await db.prepare(`SELECT
      COUNT(*) FILTER (WHERE status NOT IN ('delivered','cancelled')) AS active_orders,
      COUNT(*) FILTER (WHERE payment_status='paid' AND status <> 'cancelled') AS paid_purchases,
      COALESCE(SUM(subtotal + delivery) FILTER (WHERE payment_status='paid' AND status <> 'cancelled'), 0) AS paid_value
      FROM threepees.orders`).first();
    const active = await db.prepare(`SELECT o.*,
      EXISTS(SELECT 1 FROM threepees.order_events e WHERE e.order_id=o.id AND e.status='payment_reported') AS transfer_reported
      FROM threepees.orders o WHERE o.status NOT IN ('delivered','cancelled')
      ORDER BY o.created_at DESC LIMIT 10`).all();
    return json({
      activeOrders: Number(totals.active_orders),
      paidPurchases: Number(totals.paid_purchases),
      paidValue: Number(totals.paid_value) / 100,
      orders: active.results.map(pubOrder),
    });
  }
  if (path === "/api/admin/sales-report" && method === "GET") {
    const month = url.searchParams.get("month") || lagosMonth();
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month) || month < "2000-01" || month > "2100-12")
      fail(400, "Choose a valid reporting month.");
    return json(await salesReport(db, month));
  }
  if (path === "/api/admin/sales-report/email" && method === "POST") {
    const b = await body(req), month = typeof b.month === "string" ? b.month : "";
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month) || month < "2000-01" || month > "2100-12")
      fail(400, "Choose a valid reporting month.");
    const report = await salesReport(db, month);
    const email = salesReportEmail(report);
    const recipient = await orderNotificationEmail(db, env);
    const sent = await sendStoreEmail(env, {
      to: recipient,
      subject: `Monthly sales report · ${month}`,
      ...email,
    });
    if (!sent) fail(503, "The report email could not be sent. Check the Resend sender and API key configuration.");
    await audit(db, user(env), "email_sales_report", month);
    return json({ ok: true, recipient });
  }
  if (path === "/api/admin/site-settings" && method === "PATCH") {
    const b = await body(req);
    const current = await storefrontSettings(db);
    const announcementsEnabled = b.announcementsEnabled === undefined ? current.announcementsEnabled : b.announcementsEnabled;
    if (typeof announcementsEnabled !== "boolean") fail(400, "Choose whether to show announcements.");
    let announcements = current.announcements;
    if (b.announcements !== undefined) {
      if (!Array.isArray(b.announcements) || b.announcements.length > 10) fail(400, "Add up to 10 announcements.");
      announcements = b.announcements.map((entry) => {
        const label = str(entry.label, 60), copy = str(entry.copy, 200), action = str(entry.action, 40), href = str(entry.href, 500);
        if (!/^(https:\/\/|(?:[a-z0-9-]+\.html|#))/i.test(href)) fail(400, "Use an HTTPS link or a local page for each announcement.");
        return { label, copy, action, href };
      });
    }
    let deliveryAreas = current.deliveryAreas, openingHours = current.openingHours;
    const pickupInstructions = b.pickupInstructions === undefined ? current.pickupInstructions : str(b.pickupInstructions, 500, false);
    if (b.deliveryAreas !== undefined) {
      if (!Array.isArray(b.deliveryAreas) || b.deliveryAreas.length > 50) fail(400, "Add up to 50 delivery areas.");
      const seen = new Set();
      deliveryAreas = b.deliveryAreas.map((area) => {
        const name = str(area?.name, 80), key = name.toLocaleLowerCase();
        if (seen.has(key)) fail(400, "Delivery area names must be unique.");
        seen.add(key);
        return { name, fee: currency(area.fee), etaMinutes: integer(area.etaMinutes, 1, 10080) };
      });
    }
    if (b.openingHours !== undefined) {
      if (!Array.isArray(b.openingHours) || b.openingHours.length > 7) fail(400, "Set opening hours for up to seven days.");
      const seen = new Set();
      openingHours = b.openingHours.map((hours) => {
        const day = integer(hours?.day, 0, 6), closed = hours?.closed === true;
        if (seen.has(day)) fail(400, "Each weekday can have only one opening-hours entry.");
        seen.add(day);
        const open = closed ? "" : str(hours?.open, 5), close = closed ? "" : str(hours?.close, 5);
        if (!closed && (!/^([01]\d|2[0-3]):[0-5]\d$/.test(open) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(close) || open === close))
          fail(400, "Enter valid opening and closing times in 24-hour format.");
        return { day, open, close, closed };
      });
    }
    const t = now();
    await db.prepare("INSERT INTO threepees.site_settings(id,announcements_enabled,delivery_areas,opening_hours,pickup_instructions,updated_at,announcements) VALUES('main',$1,$2::jsonb,$3::jsonb,$4,$5,$6::jsonb) ON CONFLICT(id) DO UPDATE SET announcements_enabled=excluded.announcements_enabled,delivery_areas=excluded.delivery_areas,opening_hours=excluded.opening_hours,pickup_instructions=excluded.pickup_instructions,updated_at=excluded.updated_at,announcements=excluded.announcements")
      .bind(announcementsEnabled, JSON.stringify(deliveryAreas), JSON.stringify(openingHours), pickupInstructions, t, JSON.stringify(announcements)).run();
    await audit(db, user(env), "update_store_settings", "delivery-areas-and-hours");
    return json({ announcementsEnabled, announcements, deliveryAreas, openingHours, pickupInstructions, updated_at: t });
  }
  if (path === "/api/recipes" && method === "GET") {
    const { results } = await db.prepare(
      "SELECT * FROM threepees.recipes WHERE status='published' ORDER BY created_at DESC,id LIMIT 200",
    ).all();
    return json({ recipes: results.map(pubRecipe) });
  }
  if (path === "/api/payments/paystack/initialize" && method === "POST") {
    const uid = user(env);
    await rate(db, "paystack-start:" + uid, 15, 60);
    if (!paymentsEnabled(env)) fail(503, "Online payment is unavailable.");
    const id = str((await body(req)).id, 50);
    const order = await db.prepare("SELECT * FROM threepees.orders WHERE id=$1 AND user_id=$2 AND payment_provider='paystack'")
      .bind(id, uid).first();
    if (!order) fail(404, "Online order not found.");
    if (order.status === "cancelled" || order.payment_status !== "unpaid")
      fail(409, "This order no longer needs payment. Check order tracking.");

    // Claim the order before calling Paystack so double clicks share one checkout.
    await db.prepare(
      "UPDATE threepees.payment_attempts SET status='expired' WHERE order_id=$1 AND status='initializing' AND created_at<$2"
    ).bind(id, new Date(Date.now() - 60000).toISOString()).run();
    const reference = "3P-" + uuid();
    const claimed = await db.prepare(
      "INSERT INTO threepees.payment_attempts(reference,order_id,provider,created_at) VALUES($1,$2,'paystack',$3) ON CONFLICT DO NOTHING"
    ).bind(reference, id, now()).run();
    if (!claimed.meta.changes) {
      const existing = await db.prepare("SELECT reference,authorization_url FROM threepees.payment_attempts WHERE order_id=$1 AND status='initialized'")
        .bind(id).first();
      if (!existing?.authorization_url) fail(409, "Payment is starting. Retry in a moment.");
      return json(existing);
    }
    let link;
    try {
      const response = await fetch("https://api.paystack.co/transaction/initialize", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + env.PAYSTACK_SECRET_KEY,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: order.subtotal + order.delivery,
          currency: "NGN",
          email: order.email,
          reference,
          callback_url: new URL("/track.html", env.SITE_URL || url.origin).href,
        }),
        signal: AbortSignal.timeout(12000),
      });
      const result = await response.json();
      const checkout = new URL(result.data?.authorization_url);
      if (!response.ok || result.status !== true || result.data?.reference !== reference ||
          checkout.origin !== "https://checkout.paystack.com" || checkout.username || checkout.password)
        throw Error("Invalid payment response");
      link = checkout.href;
    } catch {
      await db.prepare("DELETE FROM threepees.payment_attempts WHERE reference=$1 AND status='initializing'")
        .bind(reference).run();
      fail(502, "Paystack could not start checkout. Retry this order without placing another one.");
    }
    const saved = await db.prepare(
      "UPDATE threepees.payment_attempts SET authorization_url=$1,status='initialized' WHERE reference=$2 AND status='initializing' AND EXISTS (SELECT 1 FROM threepees.orders WHERE id=$3 AND status!='cancelled' AND payment_status='unpaid')"
    ).bind(link, reference, id).run();
    if (!saved.meta.changes) fail(409, "Check the latest order status before paying.");
    return json({ authorization_url: link, reference });
  }
  if (path === "/api/payments/paystack/verify" && method === "GET") {
    const uid = user(env),
      reference = str(url.searchParams.get("reference") || "", 100);
    await rate(db, "paystack-verify:" + uid, 20, 60);
    if (!env.PAYSTACK_SECRET_KEY)
      fail(503, "Online payment is not configured yet.");
    const order = await db
      .prepare(
        "SELECT o.* FROM threepees.payment_attempts p JOIN threepees.orders o ON o.id=p.order_id WHERE p.reference=$1 AND p.provider='paystack' AND o.user_id=$2",
      )
      .bind(reference, uid)
      .first();
    if (!order) fail(404, "Payment not found for this order.");
    if (order.payment_status === "paid" && order.payment_reference === reference)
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
    if (charge?.reference !== reference)
      fail(409, "The payment reference did not match this order.");
    if (charge.status !== "success") {
      if (["failed", "abandoned"].includes(charge.status))
        await db.prepare("UPDATE threepees.payment_attempts SET status=$1 WHERE reference=$2 AND status='initialized'").bind(charge.status, reference).run();
      return json({ paid: false, order_id: order.id, status: charge.status });
    }
    if (
      charge.currency !== "NGN" ||
      charge.amount !== order.subtotal + order.delivery ||
      String(charge.customer?.email || "").toLowerCase() !== order.email
    )
      fail(409, "The payment details do not match this order.");
    const paid = await markPaystackPaid(db, order, uid, reference, env);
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
          "SELECT o.* FROM threepees.payment_attempts p JOIN threepees.orders o ON o.id=p.order_id WHERE p.reference=$1 AND p.provider='paystack'",
        )
        .bind(reference)
        .first();
    if (!order) return json({ received: true });
    if (
      charge.status !== "success" ||
      charge.currency !== "NGN" ||
      charge.amount !== order.subtotal + order.delivery ||
      String(charge.customer?.email || "").toLowerCase() !== order.email
    )
      return json({ received: true });
    await markPaystackPaid(db, order, "paystack", reference, env);
    return json({ received: true });
  }
  if (path === "/api/media" && method === "GET") {
    const r = await db
      .prepare(
        "SELECT id,alt FROM threepees.media WHERE status='published' ORDER BY created_at DESC LIMIT 1000",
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
    const { results } = await db
      .prepare(
        `SELECT id,name,category,size,price,stock,image,description,ingredients,storage,status,family,lead,case_pack,details,created_at,updated_at
         FROM threepees.products
         WHERE status='published'
         ORDER BY created_at,id LIMIT 1000`,
      )
      .all();
    return json({
      products: results.map(pubProduct),
      onlinePayment: paymentsEnabled(env),
    });
  }
  if (path === "/api/admin/products" && method === "GET") {
    const r = await db
      .prepare("SELECT * FROM threepees.products ORDER BY created_at DESC LIMIT 1000")
      .all();
    return json({ products: r.results.map(pubProduct) });
  }
  if (path === "/api/admin/recipes" && method === "GET") {
    const { results } = await db.prepare(
      "SELECT * FROM threepees.recipes ORDER BY updated_at DESC,id LIMIT 500",
    ).all();
    return json({ recipes: results.map((recipe) => ({ ...pubRecipe(recipe), status: recipe.status, updated_at: recipe.updated_at })) });
  }
  if (path === "/api/admin/recipes" && method === "POST") {
    const b = await body(req);
    const title = str(b.title, 160);
    const id = (b.id ? str(b.id, 80) : title.toLowerCase()
      .normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")).toLowerCase();
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) fail(400, "Use a recipe title with letters and numbers for its web address.");
    const status = str(b.status, 12);
    if (!["draft", "published"].includes(status)) fail(400, "Choose draft or published.");
    const image = str(b.image || "", 150, false);
    if (status === "published" && !image) fail(400, "Choose a photo before publishing the recipe.");
    await validateImage(db, image, status, assets);
    const ingredients = recipeLines(b.ingredients, "ingredients", 80, 500);
    const steps = recipeLines(b.steps, "steps", 80, 1500);
    const productIds = recipeLines(b.product_ids || [], "product links", 30, 80, 0);
    const referenceName = str(b.reference_name || "", 160, false);
    const referenceUrl = str(b.reference_url || "", 500, false);
    if (referenceUrl) {
      try {
        const reference = new URL(referenceUrl);
        if (!["http:", "https:"].includes(reference.protocol)) throw new Error();
      } catch { fail(400, "Enter a valid recipe reference URL."); }
    }
    if (Boolean(referenceName) !== Boolean(referenceUrl))
      fail(400, "Enter both the recipe source name and its URL, or leave both blank.");
    const t = now();
    await db.prepare(
      `INSERT INTO threepees.recipes(id,title,image,image_alt,meta,intro,ingredients,steps,product_ids,reference_name,reference_url,status,created_at,updated_at)
       VALUES($1,$2,$3,$4,$5,$6,$7::jsonb,$8::jsonb,$9::jsonb,$10,$11,$12,$13,$13)
       ON CONFLICT(id) DO UPDATE SET title=EXCLUDED.title,image=EXCLUDED.image,image_alt=EXCLUDED.image_alt,meta=EXCLUDED.meta,intro=EXCLUDED.intro,ingredients=EXCLUDED.ingredients,steps=EXCLUDED.steps,product_ids=EXCLUDED.product_ids,reference_name=EXCLUDED.reference_name,reference_url=EXCLUDED.reference_url,status=EXCLUDED.status,updated_at=EXCLUDED.updated_at`,
    ).bind(
      id, title, image, str(b.image_alt || "", 300, false), str(b.meta || "", 120, false),
      str(b.intro || "", 1500, false), JSON.stringify(ingredients), JSON.stringify(steps),
      JSON.stringify(productIds), referenceName, referenceUrl, status, t,
    ).run();
    await audit(db, user(env), "save_recipe_" + status, id);
    return json({ ok: true, id });
  }
  if (/^\/api\/admin\/recipes\/[a-z0-9-]+$/.test(path) && method === "DELETE") {
    const id = decodeURIComponent(path.split("/").pop());
    await db.prepare("DELETE FROM threepees.recipes WHERE id=$1").bind(id).run();
    await audit(db, user(env), "delete_recipe", id);
    return json({ ok: true });
  }
  if (path === "/api/admin/staff" && method === "GET") {
    const { results } = await db.prepare(
      "SELECT user_id,email,full_name,status,created_at FROM threepees.staff ORDER BY created_at DESC,email LIMIT 500",
    ).all();
    return json({ staff: results });
  }
  if (path === "/api/admin/staff" && method === "POST") {
    const b = await body(req);
    const email = str(b.email, 254).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail(400, "Enter a valid staff email address.");
    const fullName = str(b.full_name || "", 120, false);
    await rate(db, "staff-invite:" + user(env), 10, 60);
    const target = env.SITE_URL
      ? "invite?redirect_to=" + encodeURIComponent(env.SITE_URL.replace(/\/+$/, "") + "/admin.html")
      : "invite";
    const invited = await supabaseAdminRequest(env, target, {
      method: "POST",
      body: JSON.stringify({ email, data: { full_name: fullName } }),
    });
    const invitedId = invited?.id || invited?.user?.id;
    if (!invitedId) fail(502, "Supabase did not return the invited staff account.");
    try {
      await db.prepare(
        "INSERT INTO threepees.staff(user_id,email,full_name,status,created_at) VALUES($1,$2,$3,'active',$4)",
      ).bind(invitedId, email, fullName, now()).run();
    } catch {
      await supabaseAdminRequest(env, "admin/users/" + encodeURIComponent(invitedId), { method: "DELETE" }).catch(() => {});
      fail(409, "A staff account with this email already exists or could not be saved.");
    }
    await audit(db, user(env), "invite_staff", invitedId);
    return json({ ok: true, user_id: invitedId });
  }
  if (/^\/api\/admin\/staff\/[a-f0-9-]+$/.test(path) && method === "PATCH") {
    const id = decodeURIComponent(path.split("/").pop());
    if (id === env.SUPABASE_ADMIN_USER_ID) fail(400, "The store owner cannot be disabled here.");
    const status = str((await body(req)).status, 12);
    if (!["active", "disabled"].includes(status)) fail(400, "Choose active or disabled.");
    const result = await db.prepare("UPDATE threepees.staff SET status=$1 WHERE user_id=$2")
      .bind(status, id).run();
    if (result.meta.changes !== 1) fail(404, "Staff account not found.");
    await audit(db, user(env), "staff_" + status, id);
    return json({ ok: true });
  }
  if (path === "/api/admin/import-supplied" && method === "POST")
    return json(await importSupplied(db, user(env), assets));
  if (path === "/api/admin/import" && method === "POST") {
    const count = await db
      .prepare("SELECT count(*)::int AS n FROM threepees.products")
      .first();
    if (count.n) fail(409, "Import is available only for an empty catalogue.");
    return json(await importSupplied(db, user(env), assets));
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
    const hasFamily = Object.hasOwn(b, "family");
    const hasLead = Object.hasOwn(b, "lead");
    const hasCasePack = Object.hasOwn(b, "case_pack") || Object.hasOwn(b, "casePack");
    const family = hasFamily ? (str(b.family || "", 80, false) || id) : id;
    const lead = hasLead ? str(b.lead || "", 300, false) : "";
    const rawPack = b.case_pack ?? b.casePack;
    const casePack =
      rawPack === undefined || rawPack === null || rawPack === ""
        ? null
        : integer(Number(rawPack), 1, 10000);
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
      b.id ? (hasFamily ? family : null) : family,
      b.id ? (hasLead ? lead : null) : lead,
      casePack,
      status,
      now(),
    ];
    if (b.id) {
      const result = await db
        .prepare(
          "UPDATE threepees.products SET name=$1,category=$2,size=$3,price=$4,stock=$5,image=$6,description=$7,ingredients=$8,storage=$9,family=COALESCE($10,family),lead=COALESCE($11,lead),case_pack=CASE WHEN $12::boolean THEN $13 ELSE case_pack END,status=$14,updated_at=$15 WHERE id=$16 AND date_trunc('milliseconds', updated_at)=date_trunc('milliseconds', $17::timestamptz) AND stock=$18",
        )
        .bind(
          ...values.slice(0, 11),
          hasCasePack,
          casePack,
          status,
          values[13],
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
      const details =
        b.details && typeof b.details === "object" && !Array.isArray(b.details)
          ? JSON.stringify(b.details)
          : "{}";
      await db
        .prepare(
          "INSERT INTO threepees.products(name,category,size,price,stock,image,description,ingredients,storage,family,lead,case_pack,status,updated_at,details,id,created_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15::jsonb,$16,$17)",
        )
        .bind(...values, details, id, now())
        .run();
    }
    await audit(db, user(env), "save_product_" + status, id);
    return json({ ok: true, id, updated_at: values[13] });
  }
  if (/^\/api\/admin\/products\/[^/]+$/.test(path) && method === "DELETE") {
    const id = path.split("/").pop();
    const used = await db
      .prepare("SELECT id FROM threepees.order_items WHERE product_id=$1 LIMIT 1")
      .bind(id)
      .first();
    if (used)
      fail(409, "This product is referenced by an order. Archive it instead.");
    await db.prepare("DELETE FROM threepees.products WHERE id=$1").bind(id).run();
    await audit(db, user(env), "delete_product", id);
    return json({ ok: true });
  }
  if (path === "/api/admin/media" && method === "GET") {
    const r = await db
      .prepare("SELECT id,filename,mime,bytes,alt,status,created_at FROM threepees.media ORDER BY created_at DESC LIMIT 1000")
      .all();
    return json({
      media: r.results.map((m) => ({ ...m, url: "/media/" + m.id })),
    });
  }
  if (path === "/api/admin/media" && method === "POST") {
    await rate(db, "upload:" + user(env), 30);
    const bytes = await limitedBody(req, 4 * 1024 * 1024),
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
    await db.prepare(
      "INSERT INTO threepees.media(id,filename,mime,bytes,alt,status,created_at,content) VALUES($1,$2,$3,$4,$5,'draft',$6,$7)"
    ).bind(id, filename, mime, bytes.length, alt, now(), new Uint8Array(bytes)).run();
    await audit(db, user(env), "upload_image", id);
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
        const used = await db
          .prepare(
            "SELECT id FROM threepees.products WHERE image=$1 AND status='published' LIMIT 1",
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
        .prepare("UPDATE threepees.media SET status=$1,alt=$2 WHERE id=$3")
        .bind(status, str(b.alt || "", 300, false), id)
        .run();
      await audit(db, user(env), "image_" + status, id);
      return json({ ok: true });
    }
    if (method === "DELETE") {
      const used = await db
        .prepare("SELECT id FROM threepees.products WHERE image=$1 LIMIT 1")
        .bind("/media/" + id)
        .first();
      if (used)
        fail(
          409,
          "This image is used by a product. Remove it from that product before deleting.",
        );
      await db.prepare("DELETE FROM threepees.media WHERE id=$1").bind(id).run();
      await audit(db, user(env), "delete_image", id);
      return json({ ok: true });
    }
  }
  if (path === "/api/orders" && method === "POST") {
    const uid = user(env);
    await rate(db, "order:" + uid, 20);
    const b = await body(req),
      key = req.headers.get("idempotency-key") || b.request_id || "";
    if (!/^[a-f0-9-]{36}$/.test(key))
      fail(400, "Refresh checkout before trying again.");
    const requestKey = await hash(uid + ":" + key);
    const previous = await db
      .prepare("SELECT r.order_id,o.payment_provider,o.subtotal,o.created_at,o.tracking_hash,o.customer_type,o.delivery,o.payment_status,o.status FROM threepees.order_requests r JOIN threepees.orders o ON o.id=r.order_id WHERE r.key=$1")
      .bind(requestKey)
      .first();
    if (previous) {
      const retryToken = typeof b.tracking_token === "string" && /^[a-f0-9]{64}$/.test(b.tracking_token) &&
        await hash(b.tracking_token) === previous.tracking_hash ? b.tracking_token : undefined;
      return json(
        {
          duplicate: true,
          id: previous.order_id,
          token: retryToken,
          created_at: previous.created_at,
          transfer_report_seconds_remaining: Math.max(0, Math.ceil((Date.parse(previous.created_at) + 1800000 - Date.now()) / 1000)) || 0,
          customer_type: previous.customer_type,
          delivery: previous.delivery / 100,
          subtotal: previous.subtotal / 100,
          onlinePayment: previous.payment_provider === "paystack",
          status: previous.status,
          payment_status: previous.payment_status,
          message:
            retryToken ? "This order was already submitted." : "This order was already submitted. Use its original private tracking link to view updates.",
        },
        200,
      );
    }
    const provider = b.payment_provider || (paymentsEnabled(env) ? "paystack" : "bank_transfer");
    if (!["paystack", "bank_transfer"].includes(provider)) fail(400, "Choose a payment method.");
    if (provider === "paystack" && !paymentsEnabled(env)) fail(503, "Online payment is unavailable.");
    const customerType = typeof b.customer_type === "string" ? b.customer_type.trim() || "personal" : b.customer_type == null ? "personal" : "";
    if (!["personal", "business"].includes(customerType)) fail(400, "Choose personal or business ordering.");
    const fulfillmentMode = typeof b.fulfillment_mode === "string" ? b.fulfillment_mode.trim() || "delivery" : b.fulfillment_mode == null ? "delivery" : "";
    if (!["delivery", "pickup"].includes(fulfillmentMode)) fail(400, "Choose delivery or pickup.");
    const name = orderText(b.name, "name", 100),
      email = orderText(b.email, "email address", 254).toLowerCase(),
      phone = orderText(b.phone, "phone number", 20),
      address = fulfillmentMode === "pickup" ? "Store pickup" : orderText(b.address, "delivery address", 250),
      area = fulfillmentMode === "pickup" ? "Pickup" : orderText(b.area, "delivery area in Lagos", 80),
      landmark = fulfillmentMode === "pickup" ? "" : str(b.landmark || "", 160, false),
      notes = str(b.notes || "", 500, false);
    const trackingToken = typeof b.tracking_token === "string" && /^[a-f0-9]{64}$/.test(b.tracking_token)
      ? b.tracking_token
      : [...crypto.getRandomValues(new Uint8Array(32))].map((x) => x.toString(16).padStart(2, "0")).join("");
    const normalizedPhone = phone.replace(/\D/g, "");
    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      !/^(?:0\d{10}|234\d{10})$/.test(normalizedPhone)
    )
      fail(400, "Enter a valid Nigerian mobile number, such as 08012345678 or +2348012345678.");
    if (!Array.isArray(b.items) || !b.items.length || b.items.length > 50)
      fail(400, "Add products to your basket.");
    const seen = new Set(),
      items = [];
    let subtotal = 0;
    for (const i of b.items) {
      if (!i || typeof i.id !== "string" || !i.id.trim())
        fail(400, "A basket item is missing its product reference. Remove it and add the product again.");
      const id = str(i.id, 80),
        quantity = integer(i.quantity, 1, 20);
      if (seen.has(id)) fail(400, "Duplicate product in basket.");
      seen.add(id);
      const p = await db
        .prepare("SELECT * FROM threepees.products WHERE id=$1 AND status='published'")
        .bind(id)
        .first();
      if (!p || p.stock < quantity || p.price <= 0)
        fail(
          409,
          "A product is unavailable or has insufficient stock. Please review your basket.",
        );
      if (!Number.isFinite(i.price) || Math.round(i.price * 100) !== p.price)
        fail(
          409,
          "A product price changed. Refresh your basket before ordering.",
        );
      items.push({ ...p, quantity });
      subtotal += p.price * quantity;
    }
    const settings = await storefrontSettings(db);
    if (settings.openingHours.length) {
      const nowAtStore = new Date(new Date().toLocaleString("en-US", { timeZone: "Africa/Lagos" }));
      const day = nowAtStore.getDay(), minute = nowAtStore.getHours() * 60 + nowAtStore.getMinutes();
      const today = settings.openingHours.find((entry) => Number(entry.day) === day);
      const toMinute = (value) => /^\d{2}:\d{2}$/.test(value) ? Number(value.slice(0, 2)) * 60 + Number(value.slice(3)) : -1;
      if (!today || today.closed || minute < toMinute(today.open) || minute >= toMinute(today.close))
        fail(409, "Online ordering is closed right now. Please return during the store’s opening hours.");
    }
    // Delivery is arranged with and paid directly to the rider.
    const delivery = 0;
    const id =
        "3P-" +
        crypto.randomUUID().replaceAll("-", "").slice(0, 12).toUpperCase(),
      token = trackingToken,
      t = now();
    const statements = [
      db
        .prepare(
          "INSERT INTO threepees.orders(id,user_id,tracking_hash,customer_name,email,phone,address,area,notes,customer_type,fulfillment_mode,landmark,subtotal,delivery,payment_provider,created_at,updated_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)",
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
          customerType,
          fulfillmentMode,
          landmark,
          subtotal,
          delivery,
          provider,
          t,
          t,
        ),
      ...items.map((p) =>
        db
          .prepare(
            "INSERT INTO threepees.order_items(id,order_id,product_id,name,size,quantity,price) VALUES($1,$2,$3,$4,$5,$6,$7)",
          )
          .bind(uuid(), id, p.id, p.name, p.size, p.quantity, p.price),
      ),
      db
        .prepare(
          "INSERT INTO threepees.order_events(id,order_id,status,note,created_at) VALUES($1,$2,$3,$4,$5)",
        )
        .bind(
          uuid(),
          id,
          "new",
          provider === "paystack" ? "Order received. Awaiting Paystack payment." : "Order received. Awaiting bank transfer.",
          t,
        ),
      db
        .prepare("INSERT INTO threepees.order_requests(key,order_id) VALUES($1,$2)")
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
      if (e.code === "23505")
        fail(
          409,
          "This order may already have been submitted. Check your orders before retrying.",
        );
      throw e;
    }
    const total = (subtotal + delivery) / 100;
    const trackingUrl = new URL("/track.html#" + new URLSearchParams({ id, key: token }).toString(), env.SITE_URL || url.origin).href;
    const itemLines = items.map(item => `${item.name} · ${item.size} × ${item.quantity} — ${formatNaira(item.price / 100 * item.quantity)}`);
    const orderEmail = `Order ${id}\nCustomer: ${name}\nType: ${customerType}\nFulfilment: ${fulfillmentMode}\nEmail: ${email}\nPhone: ${phone}\nArea: ${area}\nAddress: ${address}\nNearest landmark: ${landmark || "Not supplied"}\n\nItems\n${itemLines.join("\n")}\n\nProducts subtotal: ${formatNaira(subtotal / 100)}\nDelivery: ${fulfillmentMode === "pickup" ? "Store pickup" : "Fee paid directly to rider"}\nStore total: ${formatNaira(total)}`;
    const customerPaymentDetails = provider === "bank_transfer"
      ? `\n\nBank transfer\nBank: GTBank\nAccount name: Three Pees Foods\nAccount number: 0614077088\nAmount: ${formatNaira(total)}\nNarration: ${id}\nPlease send and report your transfer within 30 minutes.`
      : "";
    const customerOrderHtml = `<p style="margin:0 0 18px">Hello ${htmlText(name)},<br>Thank you for choosing 3Pees. We’ve received your order and are ready for the next step.</p>
      <p style="margin:0 0 20px;padding:12px 14px;border-radius:8px;background:#f2f6f1"><span style="color:#68736b;font-size:12px">ORDER REFERENCE</span><br><b style="font-size:18px">${htmlText(id)}</b></p>
      <div style="margin:0 0 22px;padding:16px;background:#f7f8f6;border:1px solid #e4e9e4;border-radius:10px">
        <h2 style="margin:0 0 8px;font-size:16px;color:#203d30">${fulfillmentMode === "pickup" ? "Pickup details" : "Delivery details"}</h2>
        <p style="margin:4px 0"><b>Contact number:</b> ${htmlText(phone)}</p>
        ${fulfillmentMode === "pickup"
          ? `<p style="margin:4px 0">Store pickup</p>`
          : `<p style="margin:4px 0"><b>Area:</b> ${htmlText(area)}</p><p style="margin:4px 0"><b>Address:</b> ${htmlText(address)}</p><p style="margin:4px 0"><b>Nearest landmark:</b> ${htmlText(landmark || "Not supplied")}</p>`}
      </div>
      <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border-collapse:collapse;font-size:13px">
        <thead><tr style="color:#68736b;text-align:left"><th style="padding:10px">Item</th><th style="padding:10px;text-align:center">Qty</th><th style="padding:10px;text-align:right">Amount</th></tr></thead>
        <tbody>${items.map(item => `<tr>
          <td style="padding:10px;border-bottom:1px solid #e8ece8"><b>${htmlText(item.name)}</b><br><span style="color:#68736b;font-size:12px">${htmlText(item.size)}</span></td>
          <td style="padding:10px;border-bottom:1px solid #e8ece8;text-align:center">${item.quantity}</td>
          <td style="padding:10px;border-bottom:1px solid #e8ece8;text-align:right;white-space:nowrap">${htmlText(formatNaira(item.price / 100 * item.quantity))}</td>
        </tr>`).join("")}</tbody>
      </table>
      <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin:12px 0 22px;font-size:14px">
        <tr><td style="padding:5px 10px">Products subtotal</td><td style="padding:5px 10px;text-align:right">${htmlText(formatNaira(subtotal / 100))}</td></tr>
        <tr><td style="padding:5px 10px">Delivery</td><td style="padding:5px 10px;text-align:right">${fulfillmentMode === "pickup" ? "Store pickup" : "Paid directly to rider"}</td></tr>
        <tr><td style="padding:10px;border-top:1px solid #dfe5df;font-weight:700">Total payable to 3Pees</td><td style="padding:10px;border-top:1px solid #dfe5df;text-align:right;font-weight:700">${htmlText(formatNaira(total))}</td></tr>
      </table>
      ${provider === "bank_transfer"
        ? `<div style="padding:18px;background:#f7f8f6;border:1px solid #e4e9e4;border-radius:10px">
            <h2 style="margin:0 0 10px;font-size:17px;color:#203d30">Bank transfer details</h2>
            <p style="margin:4px 0"><b>Bank:</b> GTBank</p><p style="margin:4px 0"><b>Account name:</b> Three Pees Foods</p>
            <p style="margin:4px 0"><b>Account number:</b> 0614077088</p><p style="margin:4px 0"><b>Amount:</b> ${htmlText(formatNaira(total))}</p>
            <p style="margin:4px 0"><b>Narration:</b> ${htmlText(id)}</p>
            <p style="margin:12px 0 0;color:#56635a">Please transfer within 30 minutes, then report your payment from your private order page. Payment is confirmed after the store verifies the bank credit.</p>
          </div>`
        : '<p style="padding:14px;background:#f2f6f1;border-radius:8px">Complete your payment through the secure checkout. We’ll email you again when it has been confirmed.</p>'}
      <p style="margin:24px 0 8px"><a href="${htmlText(trackingUrl)}" style="display:inline-block;padding:13px 20px;background:#203d30;color:#fff;text-decoration:none;border-radius:7px;font-weight:700">View your order</a></p>
      <p style="margin:8px 0 0;color:#68736b;font-size:12px">Your order link is private. Please don’t share it with anyone.</p>`;
    const [, storeNotified] = await Promise.all([
      sendStoreEmail(env, {
        to: email,
        subject: `We received order ${id}`,
        text: `Hello ${name},\n\nWe’ve received your order.\n\n${orderEmail}${customerPaymentDetails}\n\nTrack your order using this private link:\n${trackingUrl}\n\nKeep this link private.`,
        html: customerOrderHtml,
      }),
      sendStoreEmail(env, { to: await orderNotificationEmail(db, env), subject: `New store order ${id}`, text: orderEmail }),
    ]);
    if (!storeNotified) console.warn("New order notification was not delivered", id);
    return json(
      {
        id,
        token,
        created_at: t,
        transfer_report_seconds_remaining: 1800,
        customer_type: customerType,
          delivery: delivery / 100,
          fulfillment_mode: fulfillmentMode,
          area,
        onlinePayment: provider === "paystack",
        subtotal: subtotal / 100,
        status: "new",
        payment_status: "unpaid",
      },
      201,
    );
  }
  if (/^\/api\/orders\/mine\/[^/]+$/.test(path) && method === "GET") {
    const uid = user(env),
      id = path.split("/").pop();
    const o = await db
      .prepare(
        "SELECT id,status,payment_status,payment_provider,fulfillment_mode,area,subtotal,delivery,carrier,tracking_reference,created_at,updated_at FROM threepees.orders WHERE id=$1 AND user_id=$2",
      )
      .bind(id, uid)
      .first();
    if (!o) fail(404, "Order not found.");
    const e = await db
      .prepare(
        "SELECT status,note,created_at FROM threepees.order_events WHERE order_id=$1 ORDER BY created_at,id",
      )
      .bind(id)
      .all();
    return json({ order: pubOrder(o), events: e.results });
  }
  if (path === "/api/orders/mine" && method === "GET") {
    const uid = user(env);
    const r = await db
      .prepare(
        "SELECT id,status,payment_status,subtotal,delivery,created_at FROM threepees.orders WHERE user_id=$1 ORDER BY created_at DESC LIMIT 100",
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
        (env.userId || "anonymous"),
      40,
    );
    const id = str(b.id, 50).toUpperCase(),
      token = str(b.token, 100);
    if (!/^[a-f0-9]{64}$/.test(token))
      fail(404, "We could not find an order with those tracking details.");
    const o = await db
      .prepare("SELECT * FROM threepees.orders WHERE id=$1 AND tracking_hash=$2")
      .bind(id, await hash(token))
      .first();
    if (!o)
      fail(404, "We could not find an order with those tracking details.");
    const events = await db
      .prepare(
        "SELECT status,note,created_at FROM threepees.order_events WHERE order_id=$1 ORDER BY created_at,id",
      )
      .bind(id)
      .all();
    return json({
      order: {
        id: o.id,
        status: o.status,
        payment_status: o.payment_status,
        payment_provider: o.payment_provider,
        fulfillment_mode: o.fulfillment_mode,
        area: o.area,
        customer_type: o.customer_type,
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
  if (path === "/api/payment-reports" && method === "POST") {
    const b = await body(req), id = str(b.id, 50).toUpperCase(), token = str(b.token, 100);
    await rate(db, "payment-report:" + id, 3, 1800);
    if (!/^[a-f0-9]{64}$/.test(token)) fail(404, "We could not find this order.");
    const order = await db.prepare("SELECT id,email,customer_name,payment_provider,payment_status,status,created_at,tracking_hash FROM threepees.orders WHERE id=$1 AND tracking_hash=$2")
      .bind(id, await hash(token)).first();
    if (!order) fail(404, "We could not find this order.");
    if (order.payment_provider !== "bank_transfer" || order.payment_status === "paid" || order.status === "cancelled")
      fail(409, "This order cannot accept a transfer report.");
    if (Date.now() - Date.parse(order.created_at) > 30 * 60 * 1000)
      fail(410, "The 30-minute transfer reporting window has ended. Please contact the store on WhatsApp.");
    const prior = await db.prepare("SELECT id FROM threepees.order_events WHERE order_id=$1 AND status='payment_reported' LIMIT 1").bind(id).first();
    if (prior) return json({ ok: true, alreadyReported: true });
    const t = now();
    try {
      await db.prepare("INSERT INTO threepees.order_events(id,order_id,status,note,created_at) VALUES($1,$2,'payment_reported',$3,$4)")
        .bind(uuid(), id, "Customer says they have paid. The store is checking the bank statement before confirming the transfer.", t).run();
    } catch (error) {
      if (error?.code === "23505") return json({ ok: true, alreadyReported: true });
      throw error;
    }
    await sendStoreEmail(env, {
      to: await orderNotificationEmail(db, env),
      subject: `Transfer reported for ${id}`,
      text: `The customer says they sent the transfer for order ${id}.\nCustomer: ${order.customer_name}\nEmail: ${order.email}\nReported at: ${t}\n\nCheck the bank statement in your admin dashboard before confirming payment. The order remains unpaid until an admin verifies it.`,
    });
    return json({ ok: true, reportedAt: t });
  }
  if (path === "/api/admin/orders" && method === "GET") {
    const status = url.searchParams.get("status") || "";
    if (status && !stages.concat("cancelled").includes(status))
      fail(400, "Invalid order filter.");
    const r = await db
      .prepare(
        "SELECT o.*, EXISTS(SELECT 1 FROM threepees.order_events e WHERE e.order_id=o.id AND e.status='payment_reported') AS transfer_reported FROM threepees.orders o " +
          (status ? "WHERE o.status=$1 " : "") +
          "ORDER BY o.created_at DESC LIMIT 200",
      )
      .bind(...(status ? [status] : []))
      .all();
    return json({ orders: r.results.map(pubOrder) });
  }
  if (/^\/api\/admin\/orders\/[^/]+\/receipt$/.test(path) && method === "POST") {
    const id = path.split("/").at(-2);
    const order = await db.prepare("SELECT * FROM threepees.orders WHERE id=$1").bind(id).first();
    if (!order) fail(404, "Order not found.");
    if (order.payment_status !== "paid" || order.status === "cancelled")
      fail(409, "Confirm the order and its full payment before generating a receipt.");
    const options = await body(req);
    const deliverReceipt = async (receipt) => {
      if (options.sendEmail !== true) return null;
      const itemRows = receipt.items.map(item => `<tr>
        <td style="padding:10px;border-bottom:1px solid #e8ece8">${htmlText(item.name)}<br><span style="color:#68736b;font-size:12px">${htmlText(item.size)}</span></td>
        <td style="padding:10px;border-bottom:1px solid #e8ece8;text-align:center">${item.quantity}</td>
        <td style="padding:10px;border-bottom:1px solid #e8ece8;text-align:right;white-space:nowrap">${htmlText(formatNaira(item.price * item.quantity))}</td>
      </tr>`).join("");
      const text = `Hello ${receipt.customer_name},\n\nThank you for your order. Your payment receipt is ready.\n\nReceipt: ${receipt.number}\nOrder: ${receipt.order_id}\nIssued: ${receipt.issued_at}\nPayment reference: ${receipt.payment_reference}\n\n${receipt.items.map(item => `${item.name} · ${item.size} × ${item.quantity} — ${formatNaira(item.price * item.quantity)}`).join("\n")}\n\nProducts: ${formatNaira(receipt.subtotal)}\nDelivery: ${formatNaira(receipt.delivery)}\nTotal paid: ${formatNaira(receipt.total)}\n\nThank you for choosing 3Pees Foods.`;
      const html = `<p style="margin:0 0 18px">Hello ${htmlText(receipt.customer_name)},<br>Thank you for your order. Your payment receipt is ready.</p>
        <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin:0 0 22px;background:#f4f6f3;border-radius:8px;font-size:13px">
          <tr><td style="padding:10px"><b>Receipt</b></td><td style="padding:10px;text-align:right">${htmlText(receipt.number)}</td></tr>
          <tr><td style="padding:10px"><b>Order</b></td><td style="padding:10px;text-align:right">${htmlText(receipt.order_id)}</td></tr>
          <tr><td style="padding:10px"><b>Issued</b></td><td style="padding:10px;text-align:right">${htmlText(receipt.issued_at)}</td></tr>
          <tr><td style="padding:10px"><b>Payment reference</b></td><td style="padding:10px;text-align:right">${htmlText(receipt.payment_reference)}</td></tr>
        </table>
        <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border-collapse:collapse;font-size:13px">
          <thead><tr style="color:#68736b;text-align:left"><th style="padding:10px">Item</th><th style="padding:10px;text-align:center">Qty</th><th style="padding:10px;text-align:right">Amount</th></tr></thead>
          <tbody>${itemRows}</tbody>
        </table>
        <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin-top:14px;font-size:14px">
          <tr><td style="padding:5px 10px">Products</td><td style="padding:5px 10px;text-align:right">${htmlText(formatNaira(receipt.subtotal))}</td></tr>
          <tr><td style="padding:5px 10px">Delivery</td><td style="padding:5px 10px;text-align:right">${htmlText(formatNaira(receipt.delivery))}</td></tr>
          <tr><td style="padding:10px;border-top:1px solid #dfe5df;font-weight:700">Total paid</td><td style="padding:10px;border-top:1px solid #dfe5df;text-align:right;font-weight:700">${htmlText(formatNaira(receipt.total))}</td></tr>
        </table>`;
      return sendStoreEmail(env, {
        to: receipt.email,
        subject: `Receipt ${receipt.number} for order ${receipt.order_id}`,
        text,
        html,
      });
    };
    const existing = await db.prepare("SELECT snapshot FROM threepees.order_receipts WHERE order_id=$1").bind(id).first();
    if (existing) {
      const receipt = JSON.parse(existing.snapshot);
      return json({ receipt, emailSent: await deliverReceipt(receipt) });
    }
    const items = await db.prepare("SELECT name,size,quantity,price FROM threepees.order_items WHERE order_id=$1 ORDER BY id").bind(id).all();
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
      db.prepare("INSERT INTO threepees.order_receipts(order_id,receipt_number,snapshot,created_by,created_at) VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING")
        .bind(id, receipt.number, JSON.stringify(receipt), user(env), issuedAt),
      db.prepare("INSERT INTO threepees.audit(id,user_id,action,record_id,created_at) VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING")
        .bind("receipt:" + id, user(env), "generate_receipt", id, issuedAt),
    ]);
    const saved = await db.prepare("SELECT snapshot FROM threepees.order_receipts WHERE order_id=$1").bind(id).first();
    const issued = JSON.parse(saved.snapshot);
    return json({ receipt: issued, emailSent: await deliverReceipt(issued) });
  }
  if (/^\/api\/admin\/orders\/[^/]+$/.test(path)) {
    const id = path.split("/").pop(),
      o = await db.prepare("SELECT * FROM threepees.orders WHERE id=$1").bind(id).first();
    if (!o) fail(404, "Order not found.");
    if (method === "GET") {
      const [items, events] = await Promise.all([
        db.prepare("SELECT * FROM threepees.order_items WHERE order_id=$1").bind(id).all(),
        db
          .prepare(
            "SELECT * FROM threepees.order_events WHERE order_id=$1 ORDER BY created_at,id",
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
          (status === "dispatched" && o.payment_status === "paid" && ["new", "confirmed", "processing"].includes(o.status)) ||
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
      if (o.payment_status !== "paid" && payment === "paid" && !["new", "confirmed"].includes(status))
        fail(409, "Confirm payment before updating fulfilment.");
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
      if (o.customer_type === "business" && o.subtotal > 20_000_000 && delivery !== 0)
        fail(409, "Business orders above ₦200,000 include free delivery.");
      if (o.payment_provider === "paystack" && delivery !== 0)
        fail(409, "Paystack covers products only. Arrange delivery separately.");
      if (delivery !== o.delivery && o.payment_status === "paid")
        fail(409, "A paid order’s delivery charge cannot be changed.");
      if (status !== o.status && nextIndex > 0 && payment !== "paid")
        fail(409, "Verify the full payment before preparing this order.");
      if (payment === "paid" && o.payment_status !== "paid" && o.payment_provider === "bank_transfer") {
        if (b.amount_received === undefined || b.amount_received === "")
          fail(400, "Enter the amount you verified in the bank account before marking this order paid.");
        const received = Math.round(num(b.amount_received, 0, 1_000_000_000) * 100), expected = o.subtotal + delivery;
        if (received !== expected) {
          const direction = received < expected ? "underpaid" : "overpaid";
          const discrepancyNote = `Bank credit recorded as ₦${(received / 100).toLocaleString("en-NG")}, expected ₦${(expected / 100).toLocaleString("en-NG")}. Order remains unpaid because the transfer is ${direction}.`;
          await db.prepare("INSERT INTO threepees.order_events(id,order_id,status,note,created_at) VALUES($1,$2,'payment_discrepancy',$3,$4)")
            .bind(uuid(), id, discrepancyNote, now()).run();
          await audit(db, user(env), "payment_amount_mismatch", id);
          fail(409, direction === "underpaid"
            ? "The bank credit is below the order total. Keep the order unpaid until the balance is received."
            : "The bank credit is above the order total. Keep the order unpaid while you contact the customer about the excess amount.");
        }
      }
      const carrier = str(b.carrier || "", 100, false),
        tracking = str(b.tracking_reference || "", 150, false),
        note = str(b.note || "", 500, false);
      if (status === "dispatched" && o.fulfillment_mode !== "pickup" && (!carrier || !tracking))
        fail(400, "Enter the carrier and tracking reference before dispatch.");
      const result = await db.batch([
        db
          .prepare(
            "UPDATE threepees.orders SET status=$1,payment_status=$2,payment_reference=$3,delivery=$4,carrier=$5,tracking_reference=$6,updated_at=$7 WHERE id=$8 AND date_trunc('milliseconds', updated_at)=date_trunc('milliseconds', $9::timestamptz)",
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
            "INSERT INTO threepees.order_events(id,order_id,status,note,created_at) SELECT $1,$2,$3,$4,$5 WHERE EXISTS(SELECT 1 FROM threepees.orders WHERE id=$6 AND date_trunc('milliseconds', updated_at)=date_trunc('milliseconds', $7::timestamptz))",
          )
          .bind(
            uuid(),
            id,
            status,
            note ||
              (status !== o.status
                ? status === "dispatched" ? (o.fulfillment_mode === "pickup" ? "Your order is ready for pickup." : `Order dispatched with ${carrier}. Courier reference: ${tracking}.`)
                  : status === "delivered" ? "Your order has been received and completed."
                  : status === "confirmed" && payment === "paid" ? "Payment confirmed by the store."
                  : "Order status updated."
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
      await audit(db, user(env), "update_order_" + status, id);
      const paymentJustConfirmed = payment === "paid" && o.payment_status !== "paid";
      const customerEmailSent = paymentJustConfirmed
        ? await sendStoreEmail(env, {
            to: o.email,
            subject: `Payment confirmed for order ${id}`,
            text: `Hello ${o.customer_name},\n\nWe have confirmed your payment for order ${id}.\n\nAmount received: ₦${((o.subtotal + delivery) / 100).toLocaleString("en-NG")}\nPayment reference: ${reference}\n\nThe store will continue with your ${o.fulfillment_mode === "pickup" ? "pickup" : "delivery"} order and share any further updates through your order tracking page.\n\nThank you for choosing 3Pees Foods.`,
          })
        : null;
      const fulfilmentUpdated = status !== o.status && ["dispatched", "delivered"].includes(status);
      const customerUpdateEmailSent = fulfilmentUpdated ? await sendStoreEmail(env, {
        to: o.email,
        subject: `Order ${status === "delivered" ? "completed" : "fulfilment update"} · ${id}`,
        text: `Hello ${o.customer_name},\n\n${status === "delivered" ? "Your order has been marked received and complete." : o.fulfillment_mode === "pickup" ? "Your order is ready for pickup." : `Your order has been dispatched with ${carrier}. Courier reference: ${tracking}.`}\n\nOrder reference: ${id}\n\nThank you for choosing 3Pees Foods.`,
      }) : null;
      return json({ ok: true, paymentJustConfirmed, customerEmailSent, customerUpdateEmailSent });
    }
  }
  fail(404, "This endpoint does not exist.");
}
