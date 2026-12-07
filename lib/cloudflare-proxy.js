import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";

const requestHeadersToOmit = new Set([
  "connection",
  "content-length",
  "host",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
]);
const responseHeadersToOmit = new Set([
  ...requestHeadersToOmit,
  "content-encoding",
]);

function sendError(res, status, message) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify({ error: message }));
}

function getWorkerUrl() {
  const configured = process.env.CLOUDFLARE_WORKER_URL;
  if (!configured) return { error: "missing" };

  try {
    const url = new URL(configured);
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.pathname !== "/" ||
      url.search ||
      url.hash
    ) {
      return { error: "invalid" };
    }
    return { url };
  } catch {
    return { error: "invalid" };
  }
}

export default async function proxyToCloudflare(req, res) {
  const worker = getWorkerUrl();
  if (worker.error === "missing") {
    sendError(res, 503, "Store backend is not configured.");
    return;
  }
  if (worker.error) {
    sendError(res, 500, "Store backend configuration is invalid.");
    return;
  }

  const incomingUrl = new URL(req.url || "/", "https://vercel.invalid");
  const headers = new Headers();
  for (const [name, value] of Object.entries(req.headers)) {
    if (value === undefined || requestHeadersToOmit.has(name.toLowerCase()))
      continue;
    headers.set(name, Array.isArray(value) ? value.join(", ") : String(value));
  }

  const method = req.method || "GET";
  const hasBody = method !== "GET" && method !== "HEAD";
  const body =
    !hasBody
      ? undefined
      : req.body === undefined
        ? req
        : Buffer.isBuffer(req.body) || typeof req.body === "string"
          ? req.body
          : JSON.stringify(req.body);

  let upstream;
  try {
    upstream = await fetch(
      new URL(incomingUrl.pathname + incomingUrl.search, worker.url),
      {
        method,
        headers,
        body,
        ...(body === req ? { duplex: "half" } : {}),
        redirect: "manual",
      },
    );
  } catch (error) {
    console.error("Cloudflare backend request failed:", error);
    sendError(res, 502, "Store backend is unavailable.");
    return;
  }

  res.statusCode = upstream.status;
  for (const [name, value] of upstream.headers) {
    if (responseHeadersToOmit.has(name.toLowerCase()) || name === "set-cookie")
      continue;
    res.setHeader(name, value);
  }
  const cookies =
    upstream.headers.getSetCookie?.() ||
    (upstream.headers.get("set-cookie")
      ? [upstream.headers.get("set-cookie")]
      : []);
  if (cookies.length) res.setHeader("Set-Cookie", cookies);

  if (!upstream.body || method === "HEAD") {
    res.end();
    return;
  }
  await pipeline(Readable.fromWeb(upstream.body), res);
}
