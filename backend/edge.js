import { createHandler } from "./server.js";
import { connect } from "./database.js";

export function createEdgeHandler(env, DB) {
  let site;
  try {
    site = new URL(env.SITE_URL);
    if (site.protocol !== "https:" || site.pathname !== "/" || site.search || site.hash)
      throw new Error();
  } catch {
    return async () => Response.json({ error: "Store hosting is not configured." }, { status: 503 });
  }
  const handle = createHandler(env, DB);
  return async request => {
    const incoming = new URL(request.url);
    const path = incoming.pathname.replace(/^\/(?:functions\/v1\/)?store(?=\/)/, "");
    if (!/^\/(?:api|media)\//.test(path))
      return new Response("Not found", { status: 404 });
    // Netlify proxies these paths. Use only the configured storefront origin,
    // never Host / X-Forwarded-Host, for CSRF checks and secure cookie handling.
    const target = new URL(site.origin);
    target.pathname = path;
    target.search = incoming.search;
    return handle(new Request(target, request));
  };
}

export function edgeEnvironment(secrets) {
  let keys = {};
  try { keys = JSON.parse(secrets.SUPABASE_PUBLISHABLE_KEYS || "{}"); } catch {}
  return {
    ...secrets,
    SUPABASE_PUBLISHABLE_KEY: secrets.STORE_PUBLISHABLE_KEY || keys.default || secrets.SUPABASE_ANON_KEY,
    SUPABASE_SERVICE_ROLE_KEY: secrets.STORE_SERVICE_ROLE_KEY || secrets.SUPABASE_SERVICE_ROLE_KEY,
    SUPABASE_ADMIN_USER_ID: secrets.STORE_ADMIN_USER_ID || secrets.SUPABASE_ADMIN_USER_ID,
  };
}

export function hostedEdgeHandler(secrets) {
  const env = edgeEnvironment(secrets);
  return createEdgeHandler(env, connect(env.STORE_DATABASE_URL || env.SUPABASE_DB_URL));
}
