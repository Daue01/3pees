import assert from "node:assert/strict";
import { createEdgeHandler, edgeEnvironment } from "../backend/edge.js";
import { localDatabase } from "../tools/local-db.mjs";

const { DB, pg } = await localDatabase();
const nativeFetch = globalThis.fetch;
const env = edgeEnvironment({
  SITE_URL: "https://3pees.netlify.app",
  SUPABASE_URL: "https://project.supabase.co",
  SUPABASE_PUBLISHABLE_KEYS: '{"default":"fixture-key"}',
  STORE_ADMIN_USER_ID: "owner-id",
});
assert.equal(env.SUPABASE_PUBLISHABLE_KEY, "fixture-key");
const handler = createEdgeHandler(env, DB);
function request(path, { method = "GET", data, body, cookie, origin = env.SITE_URL, headers = {} } = {}) {
  return new Request("https://project.supabase.co/functions/v1/store" + path, {
    method,
    headers: {
      Origin: origin, "X-3pees-Request": "1", "Content-Type": "application/json",
      ...(cookie ? { cookie } : {}), ...headers,
    },
    body: body ?? (data ? JSON.stringify(data) : undefined),
  });
}
async function call(path, options, status = 200) {
  const response = await handler(request(path, options));
  assert.equal(response.status, status, path);
  return response;
}
try {
  const catalogue = await call("/api/products");
  assert.equal((await catalogue.json()).products.length, 33);
  assert.match(catalogue.headers.get("set-cookie"), /__Host-threepees-guest=.*HttpOnly.*Secure/);
  await call("/api/admin/products", {}, 403);
  await call("/api/admin/products", { headers: { "oai-authenticated-user-id": "owner-id" } }, 403);
  const login = { method: "POST", data: { email: "owner@example.test", password: "fixture" } };
  await call("/api/login", { ...login, origin: "https://other.test" }, 403);
  globalThis.fetch = async (_url, options) => {
    assert.deepEqual(JSON.parse(options.body), login.data);
    return Response.json({ error: "invalid_grant", error_code: "invalid_credentials" }, { status: 400 });
  };
  const invalidPassword = await call("/api/login", login, 401);
  assert.match((await invalidPassword.json()).error, /Email or password is incorrect/);
  globalThis.fetch = async () => Response.json({ error_code: "email_not_confirmed" }, { status: 400 });
  const unconfirmed = await call("/api/login", login, 401);
  assert.match((await unconfirmed.json()).error, /Confirm the email address/);
  globalThis.fetch = async () => Response.json({ access_token: "bad", user: { id: "other-id" } });
  await call("/api/login", login, 401);
  globalThis.fetch = async () => Response.json({
    access_token: "owner-token", refresh_token: "owner-refresh", expires_in: 3600, user: { id: "owner-id" },
  });
  const signedIn = await call("/api/login", login);
  const cookie = [...signedIn.headers.get("set-cookie").matchAll(/(__Host-threepees-(?:owner|refresh)=[^;,]+)/g)].map(match => match[1]).join("; ");
  assert.match(signedIn.headers.get("set-cookie"), /HttpOnly.*Secure/);
  assert.match(signedIn.headers.get("set-cookie"), /threepees-refresh=owner-refresh/);
  assert(!signedIn.headers.get("set-cookie").includes("Domain="));
  globalThis.fetch = async (url, options) => {
    if (url.endsWith("/auth/v1/user") && options.headers.Authorization === "Bearer expired-token") return Response.json({}, { status: 401 });
    if (url.endsWith("/auth/v1/token?grant_type=refresh_token")) {
      assert.equal(JSON.parse(options.body).refresh_token, "owner-refresh");
      return Response.json({ access_token: "refreshed-owner-token", refresh_token: "rotated-refresh", expires_in: 3600, user: { id: "owner-id" } });
    }
    if (url.endsWith("/auth/v1/user") && options.headers.Authorization === "Bearer refreshed-owner-token") return Response.json({ id: "owner-id" });
    throw Error("Unexpected Supabase Auth request");
  };
  const refreshResponse = await call("/api/session", { cookie: cookie.replace("owner-token", "expired-token") });
  assert.equal((await refreshResponse.json()).admin, true);
  assert.match(refreshResponse.headers.get("set-cookie"), /owner=refreshed-owner-token/);
  assert.match(refreshResponse.headers.get("set-cookie"), /refresh=rotated-refresh/);
  const refreshedCookie = cookie.replace("owner-token", "refreshed-owner-token").replace("owner-refresh", "rotated-refresh");
  globalThis.fetch = async (url, options) => {
    assert.equal(url, env.SUPABASE_URL + "/auth/v1/user");
    assert.equal(options.headers.Authorization, "Bearer refreshed-owner-token");
    return Response.json({ id: "owner-id" });
  };
  assert.equal((await (await call("/api/session", { cookie: refreshedCookie })).json()).admin, true);
  const { products } = await (await call("/api/admin/products", { cookie: refreshedCookie })).json();
  const product = products[0];
  await call("/api/admin/products", {
    cookie: refreshedCookie, method: "POST", data: { ...product, stock: 12, original_stock: product.stock },
  });
  const changed = (await (await call("/api/products")).json()).products.find(p => p.id === product.id);
  assert.equal(changed.stock, 12);
  await call("/api/admin/products", {
    cookie: refreshedCookie, method: "POST", origin: "https://other.test",
    data: { ...product, stock: 20, original_stock: product.stock },
  }, 403);
  const png = new Uint8Array(40);
  png.set([137, 80, 78, 71, 13, 10, 26, 10]);
  const uploaded = await (await call("/api/admin/media", {
    cookie: refreshedCookie, method: "POST", body: png, headers: { "Content-Type": "image/png" },
  })).json();
  await call(uploaded.url, {}, 404);
  assert.deepEqual(new Uint8Array(await (await call(uploaded.url, { cookie: refreshedCookie })).arrayBuffer()), png);
  await call("/api/admin/media/" + uploaded.id, {
    cookie: refreshedCookie, method: "PATCH", data: { status: "published", alt: "Test image" },
  });
  assert.equal((await call(uploaded.url)).headers.get("content-type"), "image/png");
  const created = await (await call("/api/admin/products", {
    cookie: refreshedCookie, method: "POST",
    data: { name: "Edge product", category: 0, size: "1 kg", price: 100, stock: 2,
      status: "published", image: uploaded.url },
  })).json();
  assert((await (await call("/api/products")).json()).products.some(p => p.id === created.id));
  const signedOut = await call("/api/logout", { cookie, method: "POST" });
  assert.match(signedOut.headers.get("set-cookie"), /Max-Age=0/);
  globalThis.fetch = async () => Response.json({}, { status: 401 });
  await call("/api/admin/products", { cookie }, 403);
  assert.equal((await createEdgeHandler({}, DB)(request("/api/products"))).status, 503);
  await call("/unrelated", {}, 404);
  console.log("PASS Supabase Edge routing, owner login, CSRF, stock edits, product creation, image visibility and logout.");
} finally {
  globalThis.fetch = nativeFetch;
  await pg.close();
}
