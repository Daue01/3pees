import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const context = vm.createContext({
  money: n => "₦" + Number(n).toLocaleString("en-NG"),
  esc: value => String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;"),
});
vm.runInContext(fs.readFileSync("js/sales-dashboard.js", "utf8"), context);
const month = "2025-02";
const monthly = Array.from({ length: 12 }, (_, i) => ({
  period: new Date(Date.UTC(2024, 2 + i, 1)).toISOString().slice(0, 7),
  sales: i * 1000, orders: i, units: i * 2, delivery: 0,
}));
const report = {
  month, monthly, daily: [{ period: "2025-02-03", sales: 11000, orders: 11 }],
  products: [{ name: "Rice & Beans", size: "1 kg", units: 22, sales: 11000 }],
};
for (const mode of ["monthly", "daily"]) {
  for (const metric of ["sales", "orders", "average"]) {
    const html = context.salesDashboard(report, month, mode, metric, false, "");
    assert.match(html, /Sales overview/);
    assert.match(html, /Rice &amp; Beans/);
    assert.match(html, /data-sales-point/);
    assert.doesNotMatch(html, /NaN|undefined/);
  }
}
assert.match(context.salesDashboard(null, month, "monthly", "sales", false, "Unavailable"), /Try again/);
console.log("PASS: sales dashboard monthly and daily rendering, metrics and error state.");
