"use strict";

function salesCurrentMonth() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Lagos", year: "numeric", month: "2-digit",
  }).formatToParts(new Date());
  return parts.find(p => p.type === "year").value + "-" + parts.find(p => p.type === "month").value;
}
function salesShiftMonth(month, offset) {
  const [year, index] = month.split("-").map(Number);
  return new Date(Date.UTC(year, index - 1 + offset, 1)).toISOString().slice(0, 7);
}
function salesMonthLabel(month, short = false) {
  return new Date(month + "-01T12:00:00Z").toLocaleDateString("en-NG", {
    timeZone: "UTC", month: short ? "short" : "long", ...(short ? {} : { year: "numeric" }),
  });
}
function salesMetricValue(bucket, metric) {
  if (!bucket) return 0;
  if (metric === "average") return bucket.orders ? bucket.sales / bucket.orders : 0;
  return Number(bucket[metric] || 0);
}
function salesFormat(value, metric) {
  return metric === "sales" || metric === "average" ? money(value) : Number(value).toLocaleString("en-NG");
}
function salesChange(value, previous) {
  if (!previous) return value ? '<span class="sales-change neutral">New activity</span>' : '<span class="sales-change neutral">No change</span>';
  const change = (value - previous) / previous * 100;
  const label = Math.abs(change).toFixed(1).replace(/\.0$/, "") + "%";
  return `<span class="sales-change ${change > 0 ? "up" : change < 0 ? "down" : "neutral"}">${change > 0 ? "↑ " : change < 0 ? "↓ " : ""}${label}</span>`;
}
function salesNiceMax(value) {
  if (value <= 0) return 1;
  const scale = 10 ** Math.floor(Math.log10(value));
  return ([1, 2, 5, 10].find(n => n * scale >= value) || 10) * scale;
}
function salesChart(report, mode, metric) {
  const selected = report.monthly.at(-1);
  const compactLayout = typeof window !== "undefined" && window.matchMedia("(max-width: 600px)").matches;
  let buckets;
  if (mode === "monthly") buckets = report.monthly;
  else {
    const [year, month] = report.month.split("-").map(Number);
    const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const map = new Map(report.daily.map(row => [row.period, row]));
    buckets = Array.from({ length: days }, (_, i) => {
      const period = report.month + "-" + String(i + 1).padStart(2, "0");
      return map.get(period) || { period, sales: 0, orders: 0 };
    });
  }
  const values = buckets.map(row => salesMetricValue(row, metric));
  const nice = salesNiceMax(Math.max(...values));
  const max = metric === "orders" ? Math.max(4, Math.ceil(nice / 4) * 4) : nice;
  const width = compactLayout ? 360 : 760, height = compactLayout ? 214 : 252;
  const left = compactLayout ? 58 : 86, right = width - 12, top = 16, bottom = compactLayout ? 180 : 218;
  const step = (right - left) / buckets.length;
  const barWidth = Math.min(34, step * .62);
  const compact = n => {
    const formatted = new Intl.NumberFormat("en-NG", { notation: "compact", maximumFractionDigits: 1 }).format(n);
    return (metric === "sales" || metric === "average" ? "₦" : "") + formatted;
  };
  const grid = Array.from({ length: 5 }, (_, i) => {
    const y = bottom - (bottom - top) * i / 4;
    return `<line x1="${left}" x2="${right}" y1="${y}" y2="${y}" class="sales-gridline"/>
      <text x="${left - 10}" y="${y + 4}" text-anchor="end" class="sales-axis">${esc(compact(max * i / 4))}</text>`;
  }).join("");
  const bars = buckets.map((row, i) => {
    const x = left + step * (i + .5);
    const height = values[i] / max * (bottom - top);
    const label = mode === "monthly" ? salesMonthLabel(row.period) : salesMonthLabel(report.month, true) + " " + (i + 1);
    const value = salesFormat(values[i], metric);
    const tick = mode === "monthly" ? (compactLayout && i % 2 === 0 ? "" : salesMonthLabel(row.period, true)) :
      (i === 0 || (i + 1) % 5 === 0 || i === buckets.length - 1 ? String(i + 1) : "");
    return `<g class="sales-point" tabindex="0" role="img" data-sales-point data-label="${esc(label)}" data-value="${esc(value)}" aria-label="${esc(label + ": " + value)}">
      <rect x="${x - step / 2}" y="${top}" width="${step}" height="${bottom - top}" fill="transparent"/>
      <rect class="sales-bar" x="${x - barWidth / 2}" y="${bottom - height}" width="${barWidth}" height="${Math.max(height, 2)}" rx="4"/>
      ${tick ? `<text x="${x}" y="${bottom + 23}" text-anchor="middle" class="sales-axis">${esc(tick)}</text>` : ""}
    </g>`;
  }).join("");
  return `<svg class="sales-chart" viewBox="0 0 ${width} ${height}" role="group" aria-label="${esc(metric + " by " + mode)}">
    ${grid}${bars}</svg><p class="sales-chart-readout" aria-live="polite">${esc(salesMonthLabel(report.month))} · ${esc(salesFormat(salesMetricValue(selected, metric), metric))} for the month</p>`;
}
function salesDashboard(report, month, mode, metric, loading, error) {
  const currentMonth = salesCurrentMonth();
  const controls = `<div class="sales-heading"><div><div class="eyebrow">Sales analytics</div><h2>Sales overview</h2><p>Paid orders · Africa/Lagos</p></div>
    <div class="sales-period"><button type="button" data-sales-step="-1" aria-label="Previous month">‹</button>
    <label><span class="sr-only">Reporting month</span><input type="month" data-sales-month min="2000-01" max="${currentMonth}" value="${month}"></label>
    <button type="button" data-sales-step="1" aria-label="Next month" ${month >= currentMonth ? "disabled" : ""}>›</button></div></div>`;
  if (!report) return `<section class="sales-dashboard">${controls}<div class="sales-empty" role="status">${error ? esc(error) + ' <button class="btn outline" data-sales-retry>Try again</button>' : "Loading sales report…"}</div></section>`;
  const current = report.monthly.at(-1), previous = report.monthly.at(-2);
  const metrics = [["sales", "Product sales"], ["orders", "Paid orders"], ["average", "Average order value"], ["units", "Units sold"]];
  const cards = metrics.map(([key, label]) => {
    const value = salesMetricValue(current, key), prior = salesMetricValue(previous, key);
    return `<${key === "units" ? "div" : 'button type="button"'} class="sales-kpi ${metric === key ? "selected" : ""}" ${key === "units" ? "" : `data-sales-metric="${key}" aria-pressed="${metric === key}"`}>
      <span>${label}</span><strong>${esc(salesFormat(value, key))}</strong>
      <small>${salesChange(value, prior)} <span>vs previous month</span></small>
      </${key === "units" ? "div" : "button"}>`;
  }).join("");
  const top = report.products.length ? report.products.map((p, i) => {
    const share = current.sales ? Math.min(100, p.sales / current.sales * 100) : 0;
    return `<div class="sales-product"><div class="sales-product-rank">${String(i + 1).padStart(2, "0")}</div><div class="sales-product-info">
      <div><b>${esc(p.name)}</b><strong>${esc(money(p.sales))}</strong></div><small>${esc(p.size)} · ${p.units} sold</small>
      <div class="sales-share"><i style="width:${share}%"></i></div></div></div>`;
  }).join("") : '<div class="sales-empty">No paid product sales for this month.</div>';
  const chartLabel = metric === "orders" ? "Paid orders" : metric === "average" ? "Average order value" : "Product sales";
  return `<section class="sales-dashboard">${controls}<div class="sales-kpis">${cards}</div>
    <div class="sales-panels"><section class="sales-chart-panel"><div class="sales-panel-heading"><div><h3>${chartLabel} over time</h3>
      <p>${mode === "monthly" ? "Last 12 months through " + esc(salesMonthLabel(month)) : esc(salesMonthLabel(month)) + " by day"}</p></div>
      <div class="sales-switch" aria-label="Chart interval"><button type="button" data-sales-mode="monthly" aria-pressed="${mode === "monthly"}">Monthly</button>
      <button type="button" data-sales-mode="daily" aria-pressed="${mode === "daily"}">Daily</button></div></div>
      ${salesChart(report, mode, metric)}</section>
    <section class="sales-products-panel"><div class="sales-panel-heading"><div><h3>Top products</h3><p>By sales · ${esc(salesMonthLabel(month))}</p></div></div>${top}</section></div>
    <div class="sales-report-email"><p>Email a detailed report for ${esc(salesMonthLabel(month))} to the store inbox.</p><button class="btn outline" type="button" data-email-sales-report="${esc(month)}">Email this report</button></div>
    <p class="sales-footnote">Sales use the product subtotal of paid, non-cancelled orders, grouped by order date. Delivery is excluded. Comparisons use the previous full calendar month.</p>
  </section>`;
}
