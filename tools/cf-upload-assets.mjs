import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const sessionPath = process.argv[2];
const jwtPath = process.argv[3];
const completionPath = process.argv[4];
const { accountId, buckets } = JSON.parse(await fs.readFile(sessionPath, "utf8"));
const jwt = (await fs.readFile(jwtPath, "utf8")).trim();
const assetRoot = fileURLToPath(new URL("../dist/site/", import.meta.url));
const byHash = new Map();
const mimeTypes = {
  ".css": "text/css",
  ".html": "text/html",
  ".js": "text/javascript",
  ".jpg": "image/jpeg",
  ".mp4": "video/mp4",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
};

async function walk(dir) {
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await walk(fullPath);
      continue;
    }
    const bytes = await fs.readFile(fullPath);
    const ext = path.extname(fullPath).slice(1).toLowerCase();
    const hash = createHash("sha256").update(`${bytes.toString("base64")}${ext}`).digest("hex").slice(0, 32);
    if (!byHash.has(hash)) byHash.set(hash, { bytes, fullPath });
  }
}

await walk(assetRoot);
let completionJwt;
let uploaded = 0;
for (const bucket of buckets) {
  const config = [
    `url = "https://api.cloudflare.com/client/v4/accounts/${accountId}/workers/assets/upload?base64=true"`,
    `header = "Authorization: Bearer ${jwt}"`,
    "request = \"POST\"",
    "silent",
    "show-error",
    "fail-with-body",
  ];
  for (const hash of bucket) {
    const file = byHash.get(hash);
    if (!file) throw new Error(`Asset hash not found in build output: ${hash}`);
    const ext = path.extname(file.fullPath).toLowerCase();
    const base64 = file.bytes.toString("base64");
    config.push(`form = ${JSON.stringify(`${hash}=${base64};type=${mimeTypes[ext] || "application/octet-stream"}`)}`);
    uploaded++;
  }
  const response = spawnSync("curl.exe", ["--config", "-", "--http1.1"], {
    encoding: "utf8",
    input: config.join("\n"),
    maxBuffer: 1024 * 1024,
  });
  if (response.error) throw response.error;
  if (response.status !== 0) throw new Error(`Asset upload failed: ${response.stderr || ""} ${response.stdout || ""}`);
  const result = JSON.parse(response.stdout);
  if (!result.success) {
    throw new Error(JSON.stringify({ errors: result.errors }));
  }
  completionJwt ||= result.result?.jwt;
}

if (!completionJwt) throw new Error("Cloudflare did not return the asset completion token.");
await fs.writeFile(completionPath, JSON.stringify({ completionJwt, uploaded }));
process.stdout.write(`Uploaded ${uploaded} asset files across ${buckets.length} groups.\n`);
