// __SERVER_IMPORTS__
const assetPaths = new Set([...Object.keys(ASSETS), ...Object.keys(ASSET_ALIASES)]);
const csp =
  "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'self' https://chatgpt.com https://chat.openai.com; form-action 'self'; upgrade-insecure-requests";
const secureHeaders = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  "Content-Security-Policy": csp,
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
};
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    try {
      let res;
      if (url.pathname.startsWith("/api/"))
        res = await api(req, env, assetPaths);
      else if (url.pathname.startsWith("/media/"))
        res = await mediaResponse(req, env, url.pathname.slice(7));
      else {
        if (!["GET", "HEAD"].includes(req.method))
          return new Response("Method not allowed", {
            status: 405,
            headers: secureHeaders,
          });
        let path = url.pathname === "/" ? "/index.html" : url.pathname;
        if (path === "/admin") path = "/admin.html";
        if (path === "/track") path = "/track.html";
        if (path === "/admin.html" && !(await isAdmin(req))) {
          const signed = !!req.headers.get("oai-authenticated-user-id");
          res = new Response(
            `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Admin access | 3PeEs</title><link rel="stylesheet" href="css/styles.css"></head><body><main class="wrap section"><div class="eyebrow">3PeEs administration</div><h1 style="font-size:44px">${signed ? "Access restricted." : "Sign in to manage your store."}</h1><p style="margin:25px 0">${signed ? "This account is not authorized to manage the store. Use the store owner’s account." : "Administrator access requires the store owner’s authenticated account."}</p><a class="btn" target="_top" href="${signed ? "/signout-with-chatgpt?return_to=%2Fadmin.html" : "/signin-with-chatgpt?return_to=%2Fadmin.html"}">${signed ? "Switch account" : "Sign in with ChatGPT"} ↗</a><a class="text-link" href="/" style="margin-left:20px">Back to the shop</a></main></body></html>`,
            {
              status: signed ? 403 : 401,
              headers: {
                "Content-Type": "text/html;charset=utf-8",
                "Cache-Control": "private,no-store",
              },
            },
          );
        } else {
          const file = ASSETS[ASSET_ALIASES[path] || path];
          if (!file) res = new Response("Page not found", { status: 404 });
          else {
            const bytes = req.method === "HEAD"
              ? null
              : typeof Uint8Array.fromBase64 === "function"
                ? Uint8Array.fromBase64(file.body)
                : Uint8Array.from(atob(file.body), (c) => c.charCodeAt(0));
            res = new Response(bytes, {
              headers: {
                "Content-Type": file.type,
                "Cache-Control": path.endsWith(".html")
                  ? "private,no-store"
                  : "public,max-age=300",
              },
            });
          }
        }
      }
      const h = new Headers(res.headers);
      for (const [k, v] of Object.entries(secureHeaders)) h.set(k, v);
      if (url.pathname === "/checkout.html")
        h.set("Content-Security-Policy", csp.replace("script-src 'self';", "script-src 'self' https://js.paystack.co; frame-src https://checkout.paystack.com https://*.paystack.co;").replace("connect-src 'self';", "connect-src 'self' https://api.paystack.co https://checkout.paystack.com;"));
      return new Response(res.body, { status: res.status, headers: h });
    } catch (e) {
      console.error("Worker error", e?.message);
      return new Response("Temporarily unavailable. Please try again.", {
        status: 503,
        headers: secureHeaders,
      });
    }
  },
};
