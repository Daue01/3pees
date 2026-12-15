import { handle } from "../backend/server.js";

// Vercel may pass the original URL or the rewritten function URL.
export function originalRequest(request) {
  const url = new URL(request.url);
  if (url.pathname !== "/api/route") return request;
  const endpoint = (url.searchParams.get("endpoint") || "").replace(/\/$/, "");
  if (!/^[\w-]+(?:\/[\w-]+){1,3}$/.test(endpoint)) return request;
  url.pathname = "/api/" + endpoint;
  url.searchParams.delete("endpoint");
  return new Request(url, request);
}

export default {
  fetch(request) { return handle(originalRequest(request)); },
};
