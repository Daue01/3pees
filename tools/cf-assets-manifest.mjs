import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

const root = path.resolve("dist/site");
const manifest = {};
async function walk(dir) {
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await walk(fullPath);
      continue;
    }
    const bytes = await fs.readFile(fullPath);
    const extension = path.extname(fullPath).slice(1).toLowerCase();
    const hash = createHash("sha256")
      .update(bytes.toString("base64") + extension)
      .digest("hex")
      .slice(0, 32);
    const key = "/" + path.relative(root, fullPath).split(path.sep).join("/");
    manifest[key] = { hash, size: bytes.length };
  }
}

await walk(root);
await fs.mkdir(".wrangler", { recursive: true });
await fs.writeFile(".wrangler/assets-manifest.json", JSON.stringify(manifest));
process.stdout.write(JSON.stringify({ files: Object.keys(manifest).length }));
