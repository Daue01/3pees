// This directory is an older source snapshot. Build the maintained storefront.
import { fileURLToPath } from "node:url";
process.chdir(fileURLToPath(new URL("../../", import.meta.url)));
await import("../../tools/build.mjs");
