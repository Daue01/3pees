import fs from "node:fs";
import path from "node:path";
const root = process.cwd(),
  read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const types = {
  ".html": "text/html;charset=utf-8",
  ".js": "text/javascript;charset=utf-8",
  ".css": "text/css;charset=utf-8",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".mp4": "video/mp4",
  ".zip": "application/zip",
};
const assets = {};
const assetAliases = {};
const publicPath = (file) => "/" + path.relative(root, file).split(path.sep).join("/");
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    if (e.isDirectory()) walk(f);
    else if (types[path.extname(e.name)]) {
      const optimized = f.replace(/\.(jpg|png)$/i, ".webp");
      if (optimized !== f && fs.existsSync(optimized)) {
        assetAliases[publicPath(f)] = publicPath(optimized);
        continue;
      }
      assets[publicPath(f)] = {
        body: fs.readFileSync(f).toString("base64"),
        type: types[path.extname(e.name)],
      };
    }
  }
}
for (const e of fs.readdirSync(root, { withFileTypes: true })) {
  if (e.isFile() && e.name.endsWith(".html")) {
    const f = path.join(root, e.name);
    assets["/" + e.name] = {
      body: fs.readFileSync(f).toString("base64"),
      type: types[".html"],
    };
  }
}
for (const dir of ["css", "js", "images"]) walk(path.join(root, dir));
let api = read("backend/api.js")
  .replace(/^import .+;\r?\n/gm, "")
  .replaceAll("export async function", "async function");
let auth = read("backend/auth-config.js").replace("export const", "const");
let worker = read("backend/index.js").replace(
  "// __SERVER_IMPORTS__",
  () => auth +
    "\nconst suppliedSamples=" +
    read("backend/supplied-samples.json") +
    ";\nconst catalogueBrief=" +
    read("backend/catalogue-brief.json") +
    ";\nconst seed=" +
    read("backend/catalogue-seed.json") +
    ";\nconst ASSETS=" +
    JSON.stringify(assets) +
    ";\nconst ASSET_ALIASES=" +
    JSON.stringify(assetAliases) +
    ";\n" +
    api,
);
fs.mkdirSync("dist/server", { recursive: true });
fs.writeFileSync("dist/server/index.js", worker);
const cfg = {
  name: "threepees-store",
  main: "index.js",
  compatibility_date: "2026-11-01",
  d1_databases: [
    {
      binding: "DB",
      database_name: "threepees-store",
      database_id: "00000000-0000-0000-0000-000000000000",
      migrations_dir: "../../database",
    },
  ],
  r2_buckets: [{ binding: "BUCKET", bucket_name: "threepees-media" }],
};
fs.writeFileSync("dist/server/wrangler.json", JSON.stringify(cfg, null, 2));
fs.mkdirSync("dist/.openai", { recursive: true });
fs.copyFileSync(".openai/hosting.json", "dist/.openai/hosting.json");
console.log(
  "Built Worker with " + Object.keys(assets).length + " embedded static files.",
);
