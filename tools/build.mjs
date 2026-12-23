import fs from "node:fs";

const output = "dist/site";
fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(output, { recursive: true });
for (const name of fs.readdirSync(".").filter(name => name.endsWith(".html"))) {
  fs.copyFileSync(name, output + "/" + name);
}
for (const dir of ["js", "css", "images", "fonts"]) fs.cpSync(dir, output + "/" + dir, { recursive: true });
for (const name of [".htaccess", "api-proxy.php"]) {
  fs.copyFileSync(name, output + "/" + name);
}
console.log("Built storefront in dist/site");
