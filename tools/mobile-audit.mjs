import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { localDatabase } from "./local-db.mjs";
import { createHandler } from "../backend/server.js";

// Run with CHROME_PATH pointing to Chrome or Edge. Uses an isolated local database.
const chrome = process.env.CHROME_PATH || [
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
].find(file => fs.existsSync(file));
if (!chrome) throw Error("Set CHROME_PATH to your Chrome or Edge executable.");
const { DB, pg } = await localDatabase();
// Populate the isolated audit database so shopping and checkout have realistic content.
await DB.prepare("UPDATE threepees.products SET status='published', stock=10, price=CASE WHEN price > 0 THEN price ELSE 360000 END").run();
const handle = createHandler({}, DB, true);
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml",
  ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".mp4": "video/mp4" };
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://" + req.headers.host);
    if (url.pathname.startsWith("/api/")) {
      const response = await handle(new Request(url));
      res.writeHead(response.status, Object.fromEntries(response.headers));
      return res.end(Buffer.from(await response.arrayBuffer()));
    }
    const name = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
    if (!/^(?:[\w-]+\.html|(?:css|js|images|fonts|media)\/[\w./-]+)$/.test(name) || name.includes(".."))
      return res.writeHead(404).end();
    const file = path.resolve(name);
    if (!fs.statSync(file, { throwIfNoEntry: false })?.isFile()) return res.writeHead(404).end();
    res.setHeader("Content-Type", types[path.extname(file)] || "application/octet-stream");
    fs.createReadStream(file).pipe(res);
  } catch { res.writeHead(500).end(); }
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const base = "http://127.0.0.1:" + server.address().port;
fs.mkdirSync(".data", { recursive: true });
const profile = fs.mkdtempSync(path.join(process.cwd(), ".data", "mobile-audit-"));
const browser = spawn(chrome, ["--headless=new", "--remote-debugging-port=0", "--user-data-dir=" + profile,
  "--disable-crash-reporter", "--disable-breakpad", "--disable-crashpad-for-testing",
  "--disable-background-networking", "--disable-extensions", "--disable-component-update",
  "--no-first-run", "--no-default-browser-check", "about:blank"], { windowsHide: true, stdio: ["ignore", "ignore", "pipe"] });
let launchError;
let browserOutput = "";
browser.stderr.on("data", chunk => { browserOutput = (browserOutput + chunk).slice(-3000); });
browser.on("error", e => { launchError = e; });
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
let socket;
try {
  const portFile = path.join(profile, "DevToolsActivePort");
  for (let i = 0; i < 100 && !fs.existsSync(portFile); i++) {
    if (launchError) throw launchError;
    await sleep(100);
  }
  if (!fs.existsSync(portFile)) throw Error("Browser did not start: " + browserOutput);
  const port = fs.readFileSync(portFile, "utf8").split("\n")[0];
  const target = await (await fetch("http://127.0.0.1:" + port + "/json/new?about:blank", { method: "PUT" })).json();
  console.log("Browser target created.");
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  console.log("Browser connected.");
  let id = 0;
  const pending = new Map();
  const browserErrors = [];
  socket.onmessage = event => {
    const message = JSON.parse(event.data);
    if (message.method === "Runtime.exceptionThrown")
      browserErrors.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
    if (message.id && pending.has(message.id)) {
      const { resolve, reject } = pending.get(message.id);
      pending.delete(message.id);
      message.error ? reject(Error(message.error.message)) : resolve(message.result);
    }
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const key = ++id;
    const timer = setTimeout(() => {
      pending.delete(key);
      reject(Error("Browser command timed out: " + method));
    }, 60000);
    pending.set(key, {
      resolve: value => { clearTimeout(timer); resolve(value); },
      reject: error => { clearTimeout(timer); reject(error); },
    });
    socket.send(JSON.stringify({ id: key, method, params }));
  });
  const evaluate = async expression => (await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result.value;
  await send("Page.enable");
  await send("Runtime.enable");
  const product = await DB.prepare("SELECT id FROM threepees.products WHERE status='published' AND stock > 0 AND price > 0 LIMIT 1").first();
  console.log("Audit sample product:", product?.id || "none");
  if (product) await send("Page.addScriptToEvaluateOnNewDocument", {
    source: "localStorage.setItem('3pees-cart', " + JSON.stringify(JSON.stringify({ [product.id]: 1 })) + ");",
  });
  console.log("Browser ready; auditing rendered pages.");
  const requested = process.env.AUDIT_PAGES?.split(",");
  const pages = fs.readdirSync(".").filter(name => name.endsWith(".html") && (!requested || requested.includes(name))).sort();
  const widths = (process.env.AUDIT_WIDTHS || "320,375,390,768,1024").split(",").map(Number);
  for (const width of widths) {
    await send("Emulation.setDeviceMetricsOverride", { width, height: 844, deviceScaleFactor: 1, mobile: true });
    for (const page of pages) {
      const errorStart = browserErrors.length;
      if (process.env.AUDIT_DEBUG) console.log("Checking", width, page);
      await send("Page.navigate", { url: base + "/" + page });
      let ready = false;
      for (let i = 0; i < 300; i++) {
        await sleep(100);
        ready = await evaluate("location.pathname === " + JSON.stringify("/" + page) + " && document.readyState === 'complete' && !document.body?.classList.contains('admin-loading') && (!document.querySelector('script[src*=store-data]') || globalThis.STORE_READY) && (location.pathname !== '/admin.html' || !!document.querySelector('.sales-kpis, .sales-empty, .admin-login-mode form'))");
        if (ready) break;
      }
      if (!ready) {
        console.error("Page did not finish loading:", page, browserErrors.slice(-3));
        process.exitCode = 1;
        continue;
      }
      if (browserErrors.length > errorStart) {
        console.error("Browser errors:", width, page, browserErrors.slice(errorStart));
        process.exitCode = 1;
      }
      const result = await evaluate(`(() => {
        const w = document.documentElement.clientWidth;
        const overflow = [...document.querySelectorAll('body *')].filter(el => {
          const r = el.getBoundingClientRect(), style = getComputedStyle(el);
          if (!r.width || !r.height || style.visibility === 'hidden' || r.right <= w + 1 || r.left < -1) return false;
          for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
            if (['auto','scroll','hidden','clip'].includes(getComputedStyle(p).overflowX)) return false;
          }
          return true;
        }).slice(0, 5).map(el => el.tagName.toLowerCase() + '.' + String(el.className).slice(0, 65));
        return { width: w, scroll: document.documentElement.scrollWidth, overflow };
      })()`);
      if (process.env.AUDIT_DEBUG && ["index.html", "checkout.html", "shop.html"].includes(page)) {
        console.log(page, await evaluate(`({
          cart: localStorage.getItem("3pees-cart"), products: typeof products === "undefined" ? null : products.length,
          ready: globalThis.STORE_READY, loadError: globalThis.STORE_LOAD_ERROR,
          hero: [...document.querySelectorAll(".video-hero-copy, .page-hero .hero-copy")].map(el => {
            const r = el.getBoundingClientRect(); return {width:r.width, left:r.left};
          })
        })`));
      }
      if (process.env.AUDIT_SCREENSHOTS && width === 390 &&
          ["index.html", "shop.html", "checkout.html", "track.html", "admin.html"].includes(page)) {
        const directory = path.resolve(".data", "mobile-screens");
        fs.mkdirSync(directory, { recursive: true });
        const shot = await send("Page.captureScreenshot", { format: "png" });
        fs.writeFileSync(path.join(directory, page + ".png"), Buffer.from(shot.data, "base64"));
      }
      if (result.scroll > result.width + 1 || result.overflow.length) {
        console.log(width, page, JSON.stringify(result));
        process.exitCode = 1;
      }
      if (width <= 700 && page === "index.html") {
        const menuWorks = await evaluate(`(() => {
          const button = document.querySelector(".menu");
          if (!button) return false;
          button.click();
          const open = button.getAttribute("aria-expanded") === "true" && !!document.querySelector(".mobile-nav.open");
          button.click();
          return open && button.getAttribute("aria-expanded") === "false";
        })()`);
        if (!menuWorks) { console.error("Mobile navigation failed:", width); process.exitCode = 1; }
      }
    }
    console.log("Checked", width + "px", pages.length, "pages");
  }
} finally {
  if (socket?.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify({ id: 999999, method: "Browser.close" }));
    await sleep(1000);
  }
  socket?.close();
  browser.kill();
  server.close();
  await pg.close();
  await sleep(1000);
  if (path.dirname(profile) === path.resolve(".data") && path.basename(profile).startsWith("mobile-audit-")) {
    try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 3, retryDelay: 300 }); } catch {}
  }
}
