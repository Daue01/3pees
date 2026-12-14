import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { connect } from "../backend/database.js";
import { createHandler } from "../backend/server.js";
import { localDatabase } from "./local-db.mjs";

const port = Number(process.env.PORT || 3000);
const remote = connect(process.env.SUPABASE_DB_URL);
fs.mkdirSync(".data", { recursive: true });
const DB = remote || (await localDatabase(".data/postgres")).DB;
const localAdmin = !remote && !process.env.SUPABASE_URL;
const handle = createHandler(process.env, DB, localAdmin);
const types = {
  ".html": "text/html;charset=utf-8", ".js": "text/javascript;charset=utf-8",
  ".css": "text/css;charset=utf-8", ".svg": "image/svg+xml", ".jpg": "image/jpeg",
  ".png": "image/png", ".webp": "image/webp", ".mp4": "video/mp4",
};

http.createServer(async (req, res) => {
  try {
    if (!["localhost:" + port, "127.0.0.1:" + port].includes(req.headers.host)) {
      res.writeHead(403).end();
      return;
    }
    const url = new URL(req.url, "http://" + req.headers.host);
    if (url.host !== req.headers.host) return res.writeHead(403).end();
    if (/^\/(api|media)\//.test(url.pathname)) {
      const response = await handle(new Request(url, {
        method: req.method, headers: req.headers,
        body: ["GET", "HEAD"].includes(req.method) ? undefined : req, duplex: "half",
      }));
      res.writeHead(response.status, Object.fromEntries(response.headers));
      return res.end(Buffer.from(await response.arrayBuffer()));
    }
    let name = url.pathname.slice(1) || "index.html";
    if (["admin", "track"].includes(name)) name += ".html";
    if (!/^(?:[\w-]+\.html|(?:css|js|images)\/[\w./-]+)$/.test(name) ||
        name.includes("..") || !fs.statSync(name, { throwIfNoEntry: false })?.isFile())
      return res.writeHead(404).end();
    res.setHeader("Content-Type", types[path.extname(name)] || "application/octet-stream");
    fs.createReadStream(name).pipe(res);
  } catch {
    res.writeHead(500).end();
  }
}).listen(port, "127.0.0.1", () => {
  console.log("http://localhost:" + port, remote ? "Supabase" : "Local PostgreSQL",
    localAdmin ? "(local admin enabled)" : "(Supabase Auth)");
});
