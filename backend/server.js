import { randomBytes, createHash } from "node:crypto";
import { api, mediaResponse } from "./api.js";
import { connect } from "./database.js";
import bundledImages from "./bundled-images.json" with { type: "json" };

const assets = new Set(bundledImages.map(image => "/" + image));
const cookie = (req, name) => (req.headers.get("cookie") || "")
  .split(/;\s*/).find(value => value.startsWith(name + "="))?.slice(name.length + 1);
const json = (error, status) => Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });

async function authRequest(env, path, options) {
  const response = await fetch(env.SUPABASE_URL.replace(/\/+$/, "") + "/auth/v1/" + path, {
    ...options,
    headers: { apikey: env.SUPABASE_PUBLISHABLE_KEY, ...options.headers },
    signal: AbortSignal.timeout(8000),
  });
  if (response.ok) return response.json();
  if (path === "token?grant_type=password") {
    const failure = await response.json().catch(() => ({}));
    return { authFailure: {
      code: failure.error_code || failure.code || failure.error,
      status: response.status,
    } };
  }
  return null;
}

function passwordFailure(failure) {
  switch (failure?.code) {
    case "email_not_confirmed":
      return "Confirm the email address for this Supabase Auth account, then try again.";
    case "user_banned":
      return "This account is disabled. Ask the store owner to restore access.";
    case "over_request_rate_limit":
    case "too_many_requests":
      return "Too many sign-in attempts. Wait a few minutes, then try again.";
    case "invalid_credentials":
    case "invalid_grant":
      return "Email or password is incorrect. Check the owner account and password, then try again.";
    default:
      return "Supabase Auth could not sign in this account. Check that the owner account is confirmed and try again.";
  }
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
    const refreshCookie = prefix + "threepees-refresh";
    const guestCookie = prefix + "threepees-guest";
    try {
      if (["/api/login", "/api/logout", "/api/staff-setup"].includes(path)) {
        if (req.method !== "POST" || req.headers.get("origin") !== url.origin ||
            req.headers.get("x-3pees-request") !== "1") return json("Invalid request.", 403);
        const result = Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
        if (path === "/api/logout") {
          result.headers.set("Set-Cookie", ownerCookie + "=" + attrs + "; Max-Age=0");
          result.headers.append("Set-Cookie", refreshCookie + "=" + attrs + "; Max-Age=0");
          return result;
        }
        if (!authEnabled) return json("Configure Supabase Auth for the store owner.", 503);
        if (path === "/api/staff-setup") {
          const { access_token: inviteToken, password } = await req.json();
          if (typeof inviteToken !== "string" || typeof password !== "string" || password.length < 8 || password.length > 256)
            return json("Use the invitation link and choose a password of at least 8 characters.", 400);
          const invitedUser = await authRequest(env, "user", { headers: { Authorization: "Bearer " + inviteToken } });
          const staff = invitedUser?.id && DB
            ? await DB.prepare("SELECT user_id FROM threepees.staff WHERE user_id=$1 AND status='active'")
                .bind(invitedUser.id).first()
            : null;
          if (!staff) return json("This invitation is invalid or staff access has been disabled.", 401);
          const updated = await authRequest(env, "user", {
            method: "PUT",
            headers: { Authorization: "Bearer " + inviteToken, "Content-Type": "application/json" },
            body: JSON.stringify({ password }),
          });
          if (!updated?.id) return json("Could not set the password. Request a fresh invitation.", 400);
          result.headers.set("Set-Cookie", ownerCookie + "=" + inviteToken + attrs + "; Max-Age=3600");
          return result;
        }
        const { email, password } = await req.json();
        if (typeof email !== "string" || typeof password !== "string") return json("Enter your email and password.", 400);
        const session = await authRequest(env, "token?grant_type=password", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        if (session?.authFailure)
          return json(passwordFailure(session.authFailure), session.authFailure.status === 429 ? 429 : 401);
        const accountId = session?.user?.id;
        const isOwner = accountId === env.SUPABASE_ADMIN_USER_ID;
        const staff = !isOwner && accountId && DB
          ? await DB.prepare("SELECT user_id FROM threepees.staff WHERE user_id=$1 AND status='active'")
              .bind(accountId).first()
          : null;
        if (!session?.access_token || (!isOwner && !staff))
          return json("Sign-in failed. Check your email and password, then confirm that this account is the store owner or an active staff member.", 401);
        const accessLifetime = Number.isFinite(Number(session.expires_in)) ? Math.max(60, Math.min(Number(session.expires_in), 3600)) : 3600;
        result.headers.set("Set-Cookie", ownerCookie + "=" + session.access_token + attrs + "; Max-Age=" + accessLifetime);
        if (session.refresh_token) result.headers.append("Set-Cookie", refreshCookie + "=" + session.refresh_token + attrs + "; Max-Age=2592000");
        return result;
      }

      let accessToken = cookie(req, ownerCookie);
      const refreshToken = cookie(req, refreshCookie);
      let rotatedSession = null;
      const checkOwner = path === "/api/session" || path.startsWith("/api/admin/") || path.startsWith("/media/");
      let admin = localAdmin;
      let owner = localAdmin;
      let accountId = null;
      if (checkOwner && authEnabled && (accessToken || refreshToken)) {
        let account = accessToken ? await authRequest(env, "user", { headers: { Authorization: "Bearer " + accessToken } }) : null;
        if (!account && refreshToken) {
          rotatedSession = await authRequest(env, "token?grant_type=refresh_token", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ refresh_token: refreshToken }),
          });
          if (rotatedSession?.access_token && rotatedSession?.refresh_token) {
            accessToken = rotatedSession.access_token;
            account = await authRequest(env, "user", { headers: { Authorization: "Bearer " + accessToken } });
          }
        }
        accountId = account?.id || null;
        owner = accountId === env.SUPABASE_ADMIN_USER_ID;
        admin = owner;
        if (!admin && accountId && DB) {
          const staff = await DB.prepare("SELECT user_id FROM threepees.staff WHERE user_id=$1 AND status='active'")
            .bind(accountId).first();
          admin = !!staff;
        }
      }
      const existing = cookie(req, guestCookie);
      const create = !/^[a-f0-9]{64}$/.test(existing || "");
      const token = create ? randomBytes(32).toString("hex") : existing;
      const guestId = "guest:" + createHash("sha256").update(token).digest("hex");
      const context = {
        DB, admin, owner,
        userId: admin && checkOwner ? accountId || env.SUPABASE_ADMIN_USER_ID || "local-owner" : guestId,
        SUPABASE_URL: env.SUPABASE_URL,
        SUPABASE_ADMIN_USER_ID: env.SUPABASE_ADMIN_USER_ID,
        SUPABASE_SERVICE_ROLE_KEY: env.SUPABASE_SERVICE_ROLE_KEY,
        PAYSTACK_SECRET_KEY: env.PAYSTACK_SECRET_KEY,
        PAYSTACK_WEBHOOK_SECRET: env.PAYSTACK_WEBHOOK_SECRET,
        SITE_URL: env.SITE_URL,
        RESEND_API_KEY: env.RESEND_API_KEY,
        RESEND_FROM_EMAIL: env.RESEND_FROM_EMAIL,
        ORDER_NOTIFICATION_EMAIL: env.ORDER_NOTIFICATION_EMAIL,
      };
      if (path.startsWith("/media/")) return await mediaResponse(req, context, path.slice(7));
      const response = await api(req, context, assets);
      if (rotatedSession?.access_token && rotatedSession?.refresh_token) {
        const accessLifetime = Number.isFinite(Number(rotatedSession.expires_in)) ? Math.max(60, Math.min(Number(rotatedSession.expires_in), 3600)) : 3600;
        response.headers.append("Set-Cookie", ownerCookie + "=" + rotatedSession.access_token + attrs + "; Max-Age=" + accessLifetime);
        response.headers.append("Set-Cookie", refreshCookie + "=" + rotatedSession.refresh_token + attrs + "; Max-Age=2592000");
      }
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
