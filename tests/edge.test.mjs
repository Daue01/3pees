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
  globalThis.fetch = async () => Response.json({ access_token: "bad", user: { id: "other-id" } });
  await call("/api/login", login, 401);
  globalThis.fetch = async () => Response.json({
    access_token: "owner-token", expires_in: 3600, user: { id: "owner-id" },
  });
  const signedIn = await call("/api/login", login);
  const cookie = signedIn.headers.get("set-cookie").split(";")[0];
  assert.match(signedIn.headers.get("set-cookie"), /HttpOnly.*Secure/);
  assert(!signedIn.headers.get("set-cookie").includes("Domain="));
  globalThis.fetch = async (url, options) => {
    assert.equal(url, env.SUPABASE_URL + "/auth/v1/user");
    assert.equal(options.headers.Authorization, "Bearer owner-token");
    return Response.json({ id: "owner-id" });
  };
  assert.equal((await (await call("/api/session", { cookie })).json()).admin, true);
  const { products } = await (await call("/api/admin/products", { cookie })).json();
  const product = products[0];
  await call("/api/admin/products", {
    cookie, method: "POST", data: { ...product, stock: 12, original_stock: product.stock },
  });
  const changed = (await (await call("/api/products")).json()).products.find(p => p.id === product.id);
  assert.equal(changed.stock, 12);
  await call("/api/admin/products", {
    cookie, method: "POST", origin: "https://other.test",
    data: { ...product, stock: 20, original_stock: product.stock },
  }, 403);
  const png = new Uint8Array(40);
  png.set([137, 80, 78, 71, 13, 10, 26, 10]);
  const uploaded = await (await call("/api/admin/media", {
    cookie, method: "POST", body: png, headers: { "Content-Type": "image/png" },
  })).json();
  await call(uploaded.url, {}, 404);
  assert.deepEqual(new Uint8Array(await (await call(uploaded.url, { cookie })).arrayBuffer()), png);
  await call("/api/admin/media/" + uploaded.id, {
    cookie, method: "PATCH", data: { status: "published", alt: "Test image" },
  });
  assert.equal((await call(uploaded.url)).headers.get("content-type"), "image/png");
  const created = await (await call("/api/admin/products", {
    cookie, method: "POST",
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
