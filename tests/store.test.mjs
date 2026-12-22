import assert from "node:assert/strict";
import fs from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { createHmac } from "node:crypto";
import { localDatabase } from "../tools/local-db.mjs";
import { api, mediaResponse } from "../backend/api.js";
import { createHandler } from "../backend/server.js";

const { DB, pg } = await localDatabase();
const env = { DB, admin: true, userId: "owner" },
  assets = new Set(fs.readdirSync("images").map(name => "/images/" + name));
function request(
  path,
  { method = "GET", data, auth = "admin", csrf = true, extra = {}, raw } = {},
) {
  const headers = { "Content-Type": "application/json", ...extra };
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
  const { auth = "admin" } = opts;
  const res = await api(request(path, opts), {
    ...env, admin: auth === "admin", userId: auth,
  }, assets);
  const b = await res.json();
  assert.equal(res.status, status, JSON.stringify(b));
  return b;
}
await call("/api/admin/products", { auth: null }, 401);
await call("/api/admin/products", { auth: "customer" }, 403);
await call("/api/admin/import", { method: "POST", data: {}, csrf: false }, 403);
assert.equal((await call("/api/session", { auth: "customer" })).admin, false);
assert.equal((await call("/api/storefront-settings", { auth: null })).announcementsEnabled, false);
assert.equal((await call("/api/admin/site-settings")).announcementsEnabled, false);
await call("/api/admin/site-settings", {
  method: "PATCH", auth: "customer", data: { announcementsEnabled: true },
}, 403);
assert.equal((await call("/api/admin/site-settings", {
  method: "PATCH", data: { announcementsEnabled: true },
})).announcementsEnabled, true);
assert.equal((await call("/api/storefront-settings", { auth: null })).announcementsEnabled, true);
assert.equal((await call("/api/admin/site-settings", {
  method: "PATCH", data: { announcementsEnabled: false },
})).announcementsEnabled, false);
const storeConfig = await call("/api/admin/site-settings", {
  method: "PATCH", data: {
    deliveryAreas: [{ name: "Ikeja", fee: 0, etaMinutes: 60 }, { name: "Lekki", fee: 1250, etaMinutes: 120 }],
    openingHours: [],
  },
});
assert.equal(storeConfig.deliveryAreas[1].fee, 125000);
assert.equal((await call("/api/storefront-settings", { auth: null })).deliveryAreas.length, 2);
assert.equal((await DB.prepare("SELECT count(*)::int AS n FROM threepees.products").bind().first()).n, 33);
const frozenProducts = (await call("/api/products")).products.filter((p) => p.category === 7);
assert.equal(frozenProducts.length, 5);
assert(frozenProducts.every((p) => !p.catalogueOnly && p.stock === 5));
assert(
  (await call("/api/products")).products.every(
    (p) => !p.catalogueOnly && p.stock === 5,
  ),
);
// Exercise the admin import path in an empty fixture as well as the migrated one.
await pg.exec("DELETE FROM threepees.products");
await call("/api/admin/import", { method: "POST", data: {} });
assert.equal((await call("/api/products")).products.length, 0);
let ps = (await call("/api/admin/products")).products;
assert.equal(ps.length, 33);
assert(ps.every((p) => p.status === "draft" && p.stock === 0));
await call("/api/admin/import", { method: "POST", data: {} }, 409);
let p = ps.find((p) => p.id === "parboiled-rice-1kg");
const product = {
  ...p,
  name: "Parboiled Rice",
  price: 3600,
  status: "published",
  stock: 3,
  original_stock: p.stock,
};
await call("/api/admin/products", { method: "POST", data: product });
p = (await call("/api/products")).products[0];
assert.equal(p.price, 3600);
assert.equal(p.stock, 3);
await call("/api/admin/products", { method: "POST", data: product }, 409);

// Verify admin edits to price, name, description, and bundled images flow straight to storefront & checkout.
await call("/api/admin/products", {
  method: "POST",
  data: {
    ...p,
    name: "Admin Edited Rice",
    price: 4100,
    description: "Edited from admin.\n\nSecond paragraph.",
    image: "images/white-flour.png",
    stock: 4,
    original_stock: p.stock,
  },
});
const edited = (await call("/api/products")).products[0];
assert.equal(edited.name, "Admin Edited Rice");
assert.equal(edited.price, 4100);
assert.deepEqual(edited.about, ["Edited from admin.", "Second paragraph."]);
assert.equal(edited.image, "images/white-flour.png");
await call("/api/admin/products", {
  method: "POST",
  data: {
    ...edited,
    name: "Parboiled Rice",
    price: 3600,
    image: "images/parboiled-rice-1kg.webp",
    stock: 3,
    original_stock: edited.stock,
  },
});
p = (await call("/api/products")).products[0];
const orderData = {
  name: "Test Customer",
  email: "buyer@example.test",
  phone: "08012345678",
  address: "Test address",
  area: "Ikeja",
  landmark: "Test bus stop",
  notes: "No card details",
  tracking_token: [...crypto.getRandomValues(new Uint8Array(32))].map((x) => x.toString(16).padStart(2, "0")).join(""),
  items: [{ id: p.id, quantity: 2, price: 3600 }],
};
const missingAreaOrder = await call("/api/orders", {
  method: "POST",
  auth: "customer",
  data: { ...orderData, area: "" },
  extra: { "Idempotency-Key": crypto.randomUUID() },
}, 400);
assert.equal(missingAreaOrder.error, "Please enter your delivery area in Lagos.");
const blankSelections = await call("/api/orders", {
  method: "POST",
  auth: "customer",
  data: { ...orderData, customer_type: "  ", fulfillment_mode: "  ", area: "" },
  extra: { "Idempotency-Key": crypto.randomUUID() },
}, 400);
assert.equal(blankSelections.error, "Please enter your delivery area in Lagos.");
assert.equal(blankSelections.checkout_revision, 10);
const key = crypto.randomUUID();
const sentEmails = [];
const originalFetch = globalThis.fetch;
env.RESEND_API_KEY = "test-key";
env.RESEND_FROM_EMAIL = "3Pees Store <no-reply@example.test>";
env.ORDER_NOTIFICATION_EMAIL = "info@3peesfoods.com.ng";
globalThis.fetch = async (url, options) => {
  assert.equal(url, "https://api.resend.com/emails");
  sentEmails.push(JSON.parse(options.body));
  return new Response(null, { status: 200 });
};
const order = await call(
  "/api/orders",
  {
    method: "POST",
    auth: "customer",
    data: { ...orderData, landmark: "" },
    extra: { "Idempotency-Key": key },
  },
  201,
);
const orderConfirmation = sentEmails.find(message => message.to.includes("buyer@example.test"));
assert(orderConfirmation);
assert.match(orderConfirmation.html, /Parboiled Rice/);
assert.match(orderConfirmation.html, /Bank transfer details/);
assert.match(orderConfirmation.text, /GTBank/);
assert(sentEmails.some(message => message.to.includes("info@3peesfoods.com.ng") && message.subject.includes(order.id)));
assert(sentEmails.every(message => message.from === "3Pees Store <no-reply@example.test>"));
assert(sentEmails.every(message => message.html.includes("3Pees Store")));
const reportMonthParts = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Africa/Lagos", year: "numeric", month: "2-digit",
}).formatToParts(new Date());
const reportMonth = reportMonthParts.find(part => part.type === "year").value + "-" +
  reportMonthParts.find(part => part.type === "month").value;
const emailedReport = await call("/api/admin/sales-report/email", {
  method: "POST", data: { month: reportMonth },
});
assert.equal(emailedReport.ok, true);
assert.equal(emailedReport.recipient, "info@3peesfoods.com.ng");
assert(sentEmails.at(-1).subject.includes(reportMonth));
assert.match(sentEmails.at(-1).html, /Daily performance/);
assert.match(sentEmails.at(-1).text, /Top products/);
await call("/api/admin/sales-report/email", {
  method: "POST", auth: null, data: { month: reportMonth },
}, 401);
await call("/api/admin/sales-report/email", {
  method: "POST", data: { month: "not-a-month" },
}, 400);
await call("/api/contact", {
  method: "POST", auth: null,
  data: { name: "Site visitor", email: "visitor@example.test", topic: "Product question", message: "Hello 3Pees" },
});
assert.equal(sentEmails.at(-1).to[0], "info@3peesfoods.com.ng");
assert.equal(sentEmails.at(-1).reply_to, "visitor@example.test");
assert.match(sentEmails.at(-1).html, /3Pees enquiry/);
await DB.prepare("UPDATE threepees.site_settings SET order_notification_email=$1 WHERE id='main'")
  .bind("database-inbox@example.test").run();
delete env.ORDER_NOTIFICATION_EMAIL;
await call("/api/contact", {
  method: "POST", auth: null,
  data: { name: "Site visitor", email: "visitor@example.test", topic: "Find a stockist", message: "Where can I buy?" },
});
assert.equal(sentEmails.at(-1).to[0], "database-inbox@example.test");
assert.equal((await call("/api/admin/site-settings")).emailNotifications.recipient, "database-inbox@example.test");
await DB.prepare("UPDATE threepees.site_settings SET order_notification_email=$1 WHERE id='main'")
  .bind("info@3peesfoods.com.ng").run();
globalThis.fetch = originalFetch;
delete env.RESEND_API_KEY;
delete env.RESEND_FROM_EMAIL;
delete env.ORDER_NOTIFICATION_EMAIL;
const overview = await call("/api/admin/overview");
assert.equal(overview.activeOrders, 1);
assert.equal(overview.orders[0].id, order.id);
await call("/api/admin/overview", { auth: "customer" }, 403);
assert.equal(order.subtotal, 7200);
assert.equal(order.token.length, 64);
assert.equal((await call("/api/products")).products[0].stock, 1);
const duplicate = await call("/api/orders", {
  method: "POST",
  auth: "customer",
  data: { ...orderData, request_id: key },
});
assert.equal(duplicate.id, order.id);
assert.equal(duplicate.token, orderData.tracking_token);
assert.equal(duplicate.created_at, order.created_at);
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
assert.equal(track.order.customer_type, "personal");
for (const key of [
  "email",
  "phone",
  "address",
  "customer_name",
  "tracking_hash",
])
  assert(!(key in track.order));
const reported = await call("/api/payment-reports", {
  method: "POST", auth: null, data: { id: order.id, token: order.token },
});
assert.equal(reported.ok, true);
assert.equal((await call("/api/payment-reports", {
  method: "POST", auth: null, data: { id: order.id, token: order.token },
})).alreadyReported, true);
assert.match((await DB.prepare("SELECT note FROM threepees.order_events WHERE order_id=$1 AND status='payment_reported'").bind(order.id).first()).note, /store is checking the bank statement/i);
assert.equal((await DB.prepare("SELECT payment_status FROM threepees.orders WHERE id=$1").bind(order.id).first()).payment_status, "unpaid");
assert.equal((await call("/api/admin/orders")).orders.find((item) => item.id === order.id).transfer_reported, true);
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
const deliveryOrder = await call("/api/orders", {
  method: "POST", auth: "customer",
  data: { ...orderData, area: "Lekki", items: [{ id: p.id, quantity: 1, price: p.price }] },
  extra: { "Idempotency-Key": crypto.randomUUID() },
}, 201);
assert.equal(deliveryOrder.delivery, 0);
assert.equal(deliveryOrder.fulfillment_mode, "delivery");
await call("/api/admin/orders/" + deliveryOrder.id, {
  method: "PATCH", data: { ...(await call("/api/admin/orders/" + deliveryOrder.id)).order, status: "cancelled" },
});
const pickupOrder = await call("/api/orders", {
  method: "POST", auth: "customer",
  data: { ...orderData, fulfillment_mode: "pickup", items: [{ id: p.id, quantity: 1, price: p.price }] },
  extra: { "Idempotency-Key": crypto.randomUUID() },
}, 201);
assert.equal(pickupOrder.delivery, 0);
assert.equal(pickupOrder.fulfillment_mode, "pickup");
await call("/api/admin/orders/" + pickupOrder.id, {
  method: "PATCH", data: { ...(await call("/api/admin/orders/" + pickupOrder.id)).order, status: "cancelled" },
});
await call("/api/admin/site-settings", {
  method: "PATCH", data: { openingHours: [0,1,2,3,4,5,6].map((day) => ({ day, closed: true })) },
});
await call("/api/orders", {
  method: "POST", auth: "customer",
  data: { ...orderData, items: [{ id: p.id, quantity: 1, price: p.price }] },
  extra: { "Idempotency-Key": crypto.randomUUID() },
}, 409);
await call("/api/admin/site-settings", { method: "PATCH", data: { openingHours: [] } });
detail = (await call("/api/admin/orders/" + order.id)).order;
await call(
  "/api/admin/orders/" + order.id,
  { method: "PATCH", data: { ...detail, status: "confirmed" } },
  409,
);
assert.equal((await call("/api/products")).products[0].stock, 3);
await call("/api/admin/products/" + p.id, { method: "DELETE" }, 409);
// Verify a failed multi-line order rolls back both the order and its stock reservations.
const before = (await DB.prepare("SELECT stock FROM threepees.products WHERE id=$1").bind(p.id).first()).stock;
try {
  await DB.batch([
    DB.prepare(
      "INSERT INTO threepees.order_items(id,order_id,product_id,name,size,quantity,price) VALUES($1,$2,$3,$4,$5,$6,$7)",
    ).bind(crypto.randomUUID(), order.id, p.id, "Rice", "1kg", 1, 360000),
    DB.prepare(
      "INSERT INTO threepees.order_items(id,order_id,product_id,name,size,quantity,price) VALUES($1,$2,$3,$4,$5,$6,$7)",
    ).bind(crypto.randomUUID(), order.id, p.id, "Rice", "1kg", 20, 360000),
  ]);
  assert.fail("batch should fail");
} catch (e) {
  assert(String(e).includes("insufficient_stock"));
}
assert.equal(
  (await DB.prepare("SELECT stock FROM threepees.products WHERE id=$1").bind(p.id).first()).stock,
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
      { ...env, admin: false },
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
  data: { ...d, payment_status: "paid", payment_reference: "BANK-UNDER", amount_received: 3500 },
}, 409);
await call("/api/admin/orders/" + o2.id, {
  method: "PATCH",
  data: { ...d, payment_status: "paid", payment_reference: "BANK-OVER", amount_received: 3700 },
}, 409);
await call("/api/admin/orders/" + o2.id, {
  method: "PATCH",
  data: { ...d, status: "confirmed" },
}, 409);
const emailFetch = globalThis.fetch;
env.RESEND_API_KEY = "resend-fixture";
env.RESEND_FROM_EMAIL = "3Pees Orders <orders@example.test>";
try {
  globalThis.fetch = async (url, options) => {
    assert.equal(url, "https://api.resend.com/emails");
    assert.match(options.headers.Authorization, /^Bearer resend-fixture$/);
    const mail = JSON.parse(options.body);
    assert.deepEqual(mail.to, [orderData.email]);
    assert.match(mail.subject, /Payment confirmed/);
    assert.match(mail.text, /₦3,600/);
    return Response.json({ id: "email-fixture" });
  };
  const confirmed = await call("/api/admin/orders/" + o2.id, {
    method: "PATCH",
    data: { ...d, status: "confirmed", payment_status: "paid", payment_reference: "BANK-EXACT", amount_received: 3600 },
  });
  assert.equal(confirmed.paymentJustConfirmed, true);
  assert.equal(confirmed.customerEmailSent, true);
  const month = new Date(Date.now() + 3600000).toISOString().slice(0, 7);
  const report = await call("/api/admin/sales-report?month=" + month);
  assert.equal(report.monthly.length, 12);
  assert.equal(report.monthly.at(-1).period, month);
  assert(report.monthly.at(-1).sales >= 3600);
  assert(report.units >= 1);
  assert(report.products.some(item => item.id === p.id));
  const emptyReport = await call("/api/admin/sales-report?month=2001-01");
  assert.equal(emptyReport.monthly.at(-1).sales, 0);
  await call("/api/admin/sales-report?month=2026-13", {}, 400);
  await call("/api/admin/sales-report?month=" + month, { auth: "customer" }, 403);
} finally {
  globalThis.fetch = emailFetch;
  delete env.RESEND_API_KEY;
  delete env.RESEND_FROM_EMAIL;
}
d = (await call("/api/admin/orders/" + o2.id)).order;
await call("/api/admin/orders/" + o2.id,
  { method: "PATCH", data: { ...d, status: "dispatched" } }, 400);
const preparing = await call("/api/admin/orders/" + o2.id, {
  method: "PATCH",
  data: { ...d, status: "processing" },
});
assert.equal(preparing.paymentJustConfirmed, false);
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
try {
  env.RESEND_API_KEY = "resend-fixture";
  env.RESEND_FROM_EMAIL = "orders@example.test";
  globalThis.fetch = async (url, options) => {
    const message = JSON.parse(options.body);
    assert.match(message.subject, /completed/);
    assert.deepEqual(message.to, [orderData.email]);
    return Response.json({ id: "email-fixture" });
  };
  const current = (await call("/api/admin/orders/" + o2.id)).order;
  const completed = await call("/api/admin/orders/" + o2.id, {
    method: "PATCH", data: { ...current, status: "delivered" },
  });
  assert.equal(completed.customerUpdateEmailSent, true);
} finally {
  globalThis.fetch = emailFetch;
  delete env.RESEND_API_KEY;
  delete env.RESEND_FROM_EMAIL;
}
console.log(
  "PASS: owner-only access; CSRF; draft import/publication; optimistic edits; authoritative pricing; stock reservations and transactional rollback; idempotency; cancellation/restock; private tracking; order ownership; fulfilment transitions; payment reference validation; image visibility and deletion protections; invalid upload rejection.",
);

const beforeImport = (await DB.prepare("SELECT name,price,stock,status FROM threepees.products WHERE id=$1").bind(p.id).first());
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
  (await DB.prepare("SELECT name,price,stock,status FROM threepees.products WHERE id=$1").bind(p.id).first()),
  beforeImport,
);
const repeat = await call("/api/admin/import-supplied", {
  method: "POST",
  data: {},
});
assert.equal(repeat.inserted, 0);
assert.equal(
  (await DB.prepare("SELECT status FROM threepees.products WHERE id='zobo-leaves-150g'").bind().first())
    .status,
  "draft",
);
console.log(
  "PASS: supplied-product import is authorized, repeatable, draft-only and preserves existing catalogue entries.",
);

// Reference checkout, isolated database and simulated gateway. No network or real charges.
env.PAYSTACK_SECRET_KEY = "sk_test_fixture_only";
assert.equal((await call("/api/products")).onlinePayment, true);
const gatewayOrder = await call("/api/orders", {
  method: "POST", auth: "customer", data: {...orderData, items: [{id:p.id,quantity:1,price:3600}]},
  extra: {"Idempotency-Key":crypto.randomUUID()}
}, 201);
const start = () => call("/api/payments/paystack/initialize", {method:"POST",auth:"customer",data:{id:gatewayOrder.id}});
const nativeFetch = globalThis.fetch;
try {
  await call("/api/payments/paystack/initialize", {method:"POST",auth:"stranger",data:{id:gatewayOrder.id}}, 404);
  globalThis.fetch = async () => Response.json({status:false}, {status:503});
  await call("/api/payments/paystack/initialize", {method:"POST",auth:"customer",data:{id:gatewayOrder.id}}, 502);
  let initialized;
  globalThis.fetch = async (url, opts) => {
    assert.equal(url, "https://api.paystack.co/transaction/initialize");
    initialized = JSON.parse(opts.body);
    return Response.json({status:true,data:{reference:initialized.reference,authorization_url:"https://checkout.paystack.com/test"}});
  };
  const charge = await start();
  assert.equal(initialized.amount, 360000);
  assert.equal(initialized.currency, "NGN");
  assert.equal(initialized.callback_url, "https://store.test/track.html");
  assert.equal(initialized.email, orderData.email);
  assert.equal(charge.authorization_url, "https://checkout.paystack.com/test");
  assert.equal((await start()).reference, charge.reference);
  const details = {status:"success", reference:charge.reference, currency:"NGN",amount:initialized.amount,customer:{email:initialized.email}};
  const verifyPath = "/api/payments/paystack/verify?reference=" + charge.reference;
  await call(verifyPath, {auth:"stranger"}, 404);
  await call("/api/payments/paystack/webhook",{method:"POST",auth:null,csrf:false,raw:"{}"},401);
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
  assert.equal((await DB.prepare("SELECT count(*)::int AS n FROM threepees.order_events WHERE id=$1").bind("paid:"+gatewayOrder.id).first()).n,1);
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
  data: { ...customRow, price: 200001, original_stock: customRow.stock },
});
const businessOrder = await call("/api/orders", {
  method: "POST", auth: "customer",
  data: { ...orderData, customer_type: "business", items: [{ id: custom.id, quantity: 1, price: 200001 }] },
  extra: { "Idempotency-Key": crypto.randomUUID() },
}, 201);
assert.equal(businessOrder.customer_type, "business");
assert.equal(businessOrder.delivery, 0);
const businessDetail = (await call("/api/admin/orders/" + businessOrder.id)).order;
await call("/api/admin/orders/" + businessOrder.id, {
  method: "PATCH", data: { ...businessDetail, delivery: 1000 },
}, 409);
customRow = (await call("/api/admin/products")).products.find((item) => item.id === custom.id);
await call("/api/admin/products", {
  method: "POST",
  data: { ...customRow, status: "archived", original_stock: customRow.stock },
});
assert(!(await call("/api/products")).products.some((item) => item.id === custom.id));
console.log("PASS: a newly created product stays hidden as a draft, can be sold when published, and disappears when archived.");

// Exercise the same cookie and Supabase Auth boundary as the deployed function.
const production = createHandler({
  SUPABASE_URL: "https://example.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: "sb_publishable_fixture_only",
  SUPABASE_ADMIN_USER_ID: "owner-id",
}, DB);
const forged = { "oai-authenticated-user-id": "owner-id", "oai-authenticated-user-email": "admin@example.test" };
assert.equal((await production(request("/api/admin/products", {extra:forged}))).status, 403);
const guest = await production(request("/api/products"));
assert.equal((await guest.json()).onlinePayment, false);
assert.match(guest.headers.get("set-cookie"), /HttpOnly; SameSite=Lax; Secure/);
const login = () => production(request("/api/login", {
  method:"POST", data:{email:"owner@example.test",password:"fixture"},
}));
try {
  globalThis.fetch = async () => Response.json({access_token:"other",user:{id:"other-id"}});
  assert.equal((await login()).status, 401);
  globalThis.fetch = async () => Response.json({access_token:"owner-token",expires_in:3600,user:{id:"owner-id"}});
  const authenticated = await login();
  assert.equal(authenticated.status, 200);
  const cookie = authenticated.headers.get("set-cookie").split(";")[0];
  globalThis.fetch = async (url, options) => {
    assert.equal(url, "https://example.supabase.co/auth/v1/user");
    assert.equal(options.headers.Authorization, "Bearer owner-token");
    return Response.json({id:"owner-id"});
  };
  assert.equal((await production(request("/api/admin/products", {extra:{cookie}}))).status, 200);
  globalThis.fetch = async () => Response.json({}, {status:401});
  assert.equal((await production(request("/api/admin/products", {extra:{cookie}}))).status, 403);
} finally { globalThis.fetch = nativeFetch; }
console.log("PASS: guest cookie, forged identity rejection and verified Supabase owner access.");

const retryOrder = await call("/api/orders", {
  method: "POST", auth: "customer", data: {...orderData,items:[{id:p.id,quantity:1,price:3600}]},
  extra: {"Idempotency-Key":crypto.randomUUID()}
}, 201);
const retry = () => call("/api/payments/paystack/initialize", {method:"POST",auth:"customer",data:{id:retryOrder.id}});
try {
  globalThis.fetch = async (_, options) => Response.json({status:true,data:{
    reference:JSON.parse(options.body).reference,authorization_url:"https://checkout.paystack.com/test"
  }});
  const first = await retry();
  const initialize = globalThis.fetch;
  globalThis.fetch = async () => Response.json({status:true,data:{reference:first.reference,status:"failed"}});
  assert.equal((await call("/api/payments/paystack/verify?reference="+first.reference,{auth:"customer"})).paid,false);
  globalThis.fetch = initialize;
  const second = await retry();
  assert.notEqual(second.reference, first.reference);
  const notify = async (amount) => {
    const raw = JSON.stringify({event:"charge.success",data:{
      reference:second.reference,status:"success",currency:"NGN",amount,customer:{email:orderData.email},
    }});
    const signature = createHmac("sha512",env.PAYSTACK_SECRET_KEY).update(raw).digest("hex");
    await call("/api/payments/paystack/webhook",{method:"POST",auth:null,csrf:false,raw,extra:{"x-paystack-signature":signature}});
  };
  const getRetryOrder = async () => (await call("/api/admin/orders/"+retryOrder.id)).order;
  await notify(1);
  assert.equal((await getRetryOrder()).payment_status,"unpaid");
  await notify(360000);
  assert.equal((await getRetryOrder()).payment_status,"paid");
  await call("/api/admin/orders/"+retryOrder.id,{method:"PATCH",data:{...await getRetryOrder(),status:"confirmed"}});
  const issue = () => call("/api/admin/orders/"+retryOrder.id+"/receipt",{method:"POST",data:{}});
  const {receipt} = await issue();
  assert.equal(receipt.payment_reference, second.reference);
  assert.equal(receipt.total, 3600);
  assert.deepEqual((await issue()).receipt,receipt);
  const receiptEmails = [];
  env.RESEND_API_KEY = "receipt-fixture";
  env.RESEND_FROM_EMAIL = "3Pees Store <no-reply@example.test>";
  globalThis.fetch = async (url, options) => {
    assert.equal(url, "https://api.resend.com/emails");
    receiptEmails.push(JSON.parse(options.body));
    return new Response(null, { status: 200 });
  };
  const emailedReceipt = await call("/api/admin/orders/"+retryOrder.id+"/receipt",{
    method:"POST",data:{sendEmail:true},
  });
  assert.equal(emailedReceipt.emailSent, true);
  assert.match(receiptEmails[0].html, /Payment reference/);
  assert.match(receiptEmails[0].html, /Total paid/);
  delete env.RESEND_API_KEY;
  delete env.RESEND_FROM_EMAIL;
} finally { globalThis.fetch = nativeFetch; }
console.log("PASS: failed payment retry, signed webhook before redirect, wrong amount rejection and stable receipt.");

await pg.close();

const setup = fs.readFileSync("database/0000_store.sql", "utf8").replaceAll("\r\n", "\n");
assert.equal(setup, fs.readFileSync("supabase/setup.sql", "utf8").replaceAll("\r\n", "\n"),
  "Keep both Supabase SQL Editor entry points identical");
assert.doesNotMatch(setup, /\bPRAGMA\b|RAISE\(ABORT/i);
const orderMigration = fs.readFileSync("supabase/migrations/20261216220335_order_customer_type_and_transfer_reports.sql", "utf8").replaceAll("\r\n", "\n").trim();
assert(setup.includes(orderMigration), "Include the order migration changes in the fresh database setup");
const announcementsMigration = fs.readFileSync("supabase/migrations/20261217054219_announcements_visibility_setting.sql", "utf8").replaceAll("\r\n", "\n").trim();
assert(setup.includes(announcementsMigration), "Include announcement settings in the fresh database setup");
assert.match(setup, /ADD COLUMN IF NOT EXISTS fulfillment_mode TEXT NOT NULL DEFAULT 'delivery'/);
assert.match(setup, /ADD COLUMN IF NOT EXISTS delivery_areas JSONB NOT NULL DEFAULT '\[\]'::jsonb/);
assert.match(setup, /customer_type TEXT NOT NULL DEFAULT 'personal'/);
assert.match(setup, /order_events_payment_reported/);
const fresh = new PGlite();
try {
  const optional = fs.readdirSync("database").filter(f => /^000[1-6]_.*\.sql$/.test(f))
    .sort().map(f => fs.readFileSync("database/" + f, "utf8"));
  assert.equal(optional.length, 6);
  const missing = await fresh.exec(optional[0]);
  assert.match(missing.at(-1).rows[0].status, /0000_store/);
  const result = await fresh.exec(setup);
  assert.deepEqual(result.at(-1).rows, [{ products: 33, units: 165 }]);
  const categories = await fresh.query(
    "SELECT id,name,display_order FROM threepees.product_categories ORDER BY id",
  );
  assert.equal(categories.rows.length, 8);
  assert.deepEqual(categories.rows[0], {
    id: 0,
    name: "Rice & Staples",
    display_order: 0,
  });
  const columns = await fresh.query(
    "SELECT column_name,data_type FROM information_schema.columns WHERE table_schema='threepees' AND table_name='products' AND column_name IN ('category','created_at') ORDER BY column_name",
  );
  assert.deepEqual(columns.rows, [
    { column_name: "category", data_type: "smallint" },
    { column_name: "created_at", data_type: "timestamp with time zone" },
  ]);
  assert.equal(
    (await fresh.query(
      "SELECT relrowsecurity FROM pg_class WHERE oid='threepees.product_categories'::regclass",
    )).rows[0].relrowsecurity,
    true,
  );
  await fresh.exec("UPDATE threepees.products SET stock=2 WHERE id='parboiled-rice-1kg'");
  // Simulate a missing mapping in this isolated test database, then run all files twice.
  await fresh.exec("DROP TABLE threepees.range_images");
  for (let run = 0; run < 2; run++) {
    for (const script of optional) await fresh.exec(script);
  }
  const imageCheck = await fresh.query(`
    SELECT c.relrowsecurity AS protected, to_regclass('public.range_images') IS NULL AS private_only
    FROM pg_class c JOIN pg_constraint fk ON fk.conrelid = c.oid
    WHERE c.oid = 'threepees.range_images'::regclass
      AND fk.confrelid = 'threepees.media'::regclass AND fk.contype = 'f'
  `);
  assert.deepEqual(imageCheck.rows, [{ protected: true, private_only: true }]);
  const rerun = await fresh.exec(setup);
  assert.deepEqual(rerun.at(-1).rows, [{ products: 33, units: 162 }]);
  assert.equal(
    (await fresh.query("SELECT count(*)::int AS n FROM threepees.product_categories")).rows[0].n,
    8,
  );
} finally {
  await fresh.close();
}
console.log("PASS: Supabase setup, missing media guidance, image mapping repair and repeat scripts preserve inventory.");
