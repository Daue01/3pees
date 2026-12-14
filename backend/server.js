import { randomBytes, createHash } from "node:crypto";
import { api, mediaResponse } from "./api.js";
import { connect } from "./database.js";
import catalogue from "./catalogue-brief.json" with { type: "json" };

const assets = new Set(catalogue.families.flatMap(family =>
  family.variants.map(item => "/" + (item.image || family.image))));
const cookie = (req, name) => (req.headers.get("cookie") || "")
  .split(/;\s*/).find(value => value.startsWith(name + "="))?.slice(name.length + 1);
const json = (error, status) => Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });

async function authRequest(env, path, options) {
  const response = await fetch(env.SUPABASE_URL + "/auth/v1/" + path, {
    ...options,
    headers: { apikey: env.SUPABASE_PUBLISHABLE_KEY, ...options.headers },
    signal: AbortSignal.timeout(8000),
  });
  return response.ok ? response.json() : null;
}

export function createHandler(env, DB, localAdmin = false) {
  const authEnabled = env.SUPABASE_URL && env.SUPABASE_PUBLISHABLE_KEY && env.SUPABASE_ADMIN_USER_ID;
  return async function handleRequest(req) {
    const url = new URL(req.url);
    const path = url.pathname.replace(/^\/api\/media\//, "/media/");
    const secure = url.protocol === "https:";
    const prefix = secure ? "__Host-" : "";
    const attrs = "; Path=/; HttpOnly; SameSite=Lax" + (secure ? "; Secure" : "");
    const ownerCookie = prefix + "threepees-owner";
    const guestCookie = prefix + "threepees-guest";
    try {
      if (path === "/api/login" || path === "/api/logout") {
        if (req.method !== "POST" || req.headers.get("origin") !== url.origin ||
            req.headers.get("x-3pees-request") !== "1") return json("Invalid request.", 403);
        const result = Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
        if (path === "/api/logout") {
          result.headers.set("Set-Cookie", ownerCookie + "=" + attrs + "; Max-Age=0");
          return result;
        }
        if (!authEnabled) return json("Configure Supabase Auth for the store owner.", 503);
        const { email, password } = await req.json();
        if (typeof email !== "string" || typeof password !== "string") return json("Enter your email and password.", 400);
        const session = await authRequest(env, "token?grant_type=password", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        if (!session?.access_token || session.user?.id !== env.SUPABASE_ADMIN_USER_ID)
          return json("Unable to sign in as the store owner.", 401);
        result.headers.set("Set-Cookie", ownerCookie + "=" + session.access_token + attrs +
          "; Max-Age=" + Math.min(session.expires_in, 3600));
        return result;
      }

      const accessToken = cookie(req, ownerCookie);
      const checkOwner = path === "/api/session" || path.startsWith("/api/admin/") || path.startsWith("/media/");
      let admin = localAdmin;
      if (checkOwner && authEnabled && accessToken) {
        const account = await authRequest(env, "user", { headers: { Authorization: "Bearer " + accessToken } });
        admin = account?.id === env.SUPABASE_ADMIN_USER_ID;
      }
      const existing = cookie(req, guestCookie);
      const create = !/^[a-f0-9]{64}$/.test(existing || "");
      const token = create ? randomBytes(32).toString("hex") : existing;
      const guestId = "guest:" + createHash("sha256").update(token).digest("hex");
      const context = {
        DB, admin,
        userId: admin && checkOwner ? env.SUPABASE_ADMIN_USER_ID || "local-owner" : guestId,
        PAYSTACK_SECRET_KEY: env.PAYSTACK_SECRET_KEY,
        PAYSTACK_WEBHOOK_SECRET: env.PAYSTACK_WEBHOOK_SECRET,
        SITE_URL: env.SITE_URL,
      };
      if (path.startsWith("/media/")) return await mediaResponse(req, context, path.slice(7));
      const response = await api(req, context, assets);
      if (create && (path === "/api/products" || path === "/api/orders"))
        response.headers.append("Set-Cookie", guestCookie + "=" + token + attrs + "; Max-Age=2592000");
      return response;
    } catch {
      return json("Store temporarily unavailable. Please try again.", 503);
    }
  };
}

let production;
export function handle(req) {
  production ??= createHandler(process.env, connect(process.env.SUPABASE_DB_URL));
  return production(req);
}
