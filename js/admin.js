"use strict";
const $ = (s) => document.querySelector(s),
  esc = (s) =>
    String(s ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    ),
  money = (n) =>
    "₦" +
    Number(n || 0).toLocaleString("en-NG", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }),
  date = (s) =>
    new Date(s).toLocaleString("en-NG", {
      timeZone: "Africa/Lagos",
      dateStyle: "medium",
      timeStyle: "short",
    });
const cats = [
  "Rice & Staples",
  "Flour & Oats",
  "Sauces & Tomatoes",
  "Cooking Oil",
  "Chips & Snacks",
  "Nuts & Dates",
  "Drinks & Zobo",
  "Frozen Pastries",
];
const builtinImages = [
  { label: "Parboiled Rice 1 kg", value: "images/parboiled-rice-1kg.webp" },
  { label: "Parboiled Rice 2 kg", value: "images/parboiled-rice-2kg.webp" },
  { label: "Brown Beans 1 kg", value: "images/brown-beans-1kg.webp" },
  { label: "Brown Beans 2 kg", value: "images/brown-beans-2kg.webp" },
  { label: "Ofada Brown Rice 1 kg", value: "images/ofada-brown-rice-1kg.webp" },
  { label: "Ofada Brown Rice 2 kg", value: "images/ofada-brown-rice-2kg.webp" },
  { label: "White Garri 1 kg", value: "images/white-garri-1kg.webp" },
  { label: "White Garri 2 kg", value: "images/white-garri-2kg.webp" },
  { label: "White Flour 1 kg", value: "images/white-flour-1kg.webp" },
  { label: "White Flour 2 kg", value: "images/white-flour-2kg.webp" },
  { label: "Oat Flour 500 g", value: "images/oat-flour-500g.webp" },
  { label: "Quick Oats 500 g", value: "images/quick-oat-500g.webp" },
  { label: "Crushed Tomatoes 450 g", value: "images/crushed-tomatoes-450g.webp" },
  { label: "Pepper Relish 450 g", value: "images/pepper-relish-450g.webp" },
  { label: "Groundnut Oil 500 ml", value: "images/groundnuts-oil-500ml.webp" },
  { label: "Groundnut Oil 1 litre", value: "images/groundnuts-oil-1l.webp" },
  { label: "Palm Oil 500 ml", value: "images/palm-oil-500ml.webp" },
  { label: "Palm Oil 1 litre", value: "images/palm-oil-1l.webp" },
  { label: "Popcorn Kernels 300 g", value: "images/popcorn-kernels-300g.webp" },
  { label: "Ripe Plantain Chips 80 g", value: "images/ripe-plantain-chips-80g.webp" },
  { label: "Ripe Plantain Chips 200 g", value: "images/ripe-plantain-chips-200g.webp" },
  { label: "Unripe Plantain Chips 200 g", value: "images/unripe-plantain-chips-200g.webp" },
  { label: "Sweet Potato Chips 200 g", value: "images/sweet-potato-chips-200g.webp" },
  { label: "Tigernuts 250 g", value: "images/tigernut-seeds-250g.webp" },
  { label: "Whole Dates 250 g", value: "images/whole-dates-250g.webp" },
  { label: "Dates Powder 150 g", value: "images/dates-powder-150g.webp" },
  { label: "Zobo Leaves 150 g", value: "images/zobo-leaves-150g.webp" },
  { label: "Zobo Drink 500 ml", value: "images/zobo-drink-500ml.webp" },
  { label: "Frozen Meat Pie 150 g", value: "images/frozen-meat-pie-150g.webp" },
  { label: "Frozen Chicken Pie 150 g", value: "images/frozen-chicken-pie-150g.webp" },
  { label: "Frozen Fish Pie 150 g", value: "images/frozen-fish-pie-150g.webp" },
  { label: "Frozen Beef Samosa 40 g", value: "images/frozen-beef-samosa-40g.webp" },
  { label: "Frozen Vegetable Spring Roll 50 g", value: "images/frozen-vegetable-spring-roll-50g.webp" },
  { label: "White Flour (3Pees Pack)", value: "images/white-flour.png" },
  { label: "White Garri 1 kg (3Pees Pack)", value: "images/white-garri-1kg.png" },
  { label: "Brown Beans 2 kg (3Pees Pack)", value: "images/brown-beans-2kg.png" },
  { label: "Parboiled Rice 2 kg (3Pees Pack)", value: "images/parboiled-rice-2kg.png" },
  { label: "Dates (3Pees Pack)", value: "images/dates.png" },
  { label: "Whole Dates 250 g (3Pees Pack)", value: "images/whole-dates-250g.png" },
  { label: "Crushed Tomatoes 450 g (3Pees Pack)", value: "images/crushed-tomatoes-450g.png" },
  { label: "Pepper Relish 450 g (3Pees Pack)", value: "images/pepper-relish-450g.png" },
  { label: "Palm Oil 500 ml (3Pees Pack)", value: "images/palm-oil-500ml.png" },
  { label: "Groundnut Oil 1 litre (3Pees Pack)", value: "images/groundnut-oil-1l.png" },
  { label: "Ripe Plantain Chips (3Pees Pack)", value: "images/ripe-plantain-chips-200g.png" },
  { label: "Chilled Zobo Drink 500 ml (3Pees Pack)", value: "images/zobo-drink-500ml.png" },
  { label: "Zobo Leaves (3Pees Pack)", value: "images/zobo-leaves.png" },
  { label: "Tigernuts (3Pees Pack)", value: "images/tigernuts.png" },
  { label: "Popcorn Kernels (3Pees Pack)", value: "images/popcorn-kernels.png" },
  { label: "Ofada Brown Rice (3Pees Pack)", value: "images/ofada-rice.png" },
  { label: "Rice illustration", value: "images/rice.jpg" },
  { label: "Oats illustration", value: "images/oats.jpg" },
  { label: "Tomatoes illustration", value: "images/tomatoes.jpg" },
  { label: "Chips illustration", value: "images/chips.jpg" },
  { label: "Cooking Oil illustration", value: "images/oil.jpg" },
  { label: "Cashew Nuts illustration", value: "images/nuts.jpg" },
  { label: "Pastry illustration", value: "images/pastry.jpg" },
  { label: "Drink illustration", value: "images/drink.jpg" },
];
const pill = (s) => `<span class="status-pill ${esc(s)}">${esc(s)}</span>`;
function labelTables() {
  document.querySelectorAll(".admin-table").forEach((table) => {
    table.setAttribute("role", "table");
    const headings = Array.from(table.querySelectorAll("thead th")).map(
      (th) => {
        th.setAttribute("scope", "col");
        return th.textContent;
      },
    );
    table
      .querySelectorAll("thead,tbody")
      .forEach((el) => el.setAttribute("role", "rowgroup"));
    table
      .querySelectorAll("tr")
      .forEach((row) => row.setAttribute("role", "row"));
    table.querySelectorAll("tbody tr").forEach((row) =>
      row.querySelectorAll("td").forEach((cell, i) => {
        cell.dataset.label = headings[i] || "";
        cell.setAttribute("role", "cell");
      }),
    );
  });
}
let state = {
    view: location.hash === "#media" ? "media" : "overview",
    products: [],
    media: [],
    orders: [],
    recipes: [],
    staff: [],
    announcementsEnabled: false,
    emailNotifications: null,
    overview: null,
    salesMonth: salesCurrentMonth(),
    salesReport: null,
    salesLoading: false,
    salesError: "",
    salesMode: "monthly",
    salesMetric: "sales",
    deliveryAreas: [],
    openingHours: [],
    pickupInstructions: "",
    owner: false,
    authenticated: false,
    search: "",
    filter: "all",
  },
  toastTimer;
async function api(path, { method = "GET", data, raw, headers = {} } = {}) {
  if (location.protocol === "file:")
    throw Error("This admin page was opened as a local file. Start the 3Pees server, then open http://localhost:3000/admin.html so the secure admin API can connect.");
  const res = await fetch(path, {
    method,
    credentials: "same-origin",
    headers: {
      ...(method !== "GET" ? { "X-3pees-Request": "1" } : {}),
      ...(data ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
    body: raw ?? (data ? JSON.stringify(data) : undefined),
  });
  let b;
  try {
    b = await res.json();
  } catch {
    if (["localhost", "127.0.0.1"].includes(location.hostname) && location.port === "5500")
      throw Error("This Live Server preview does not run the admin API. Start the 3Pees app with npm start, then open http://localhost:3000/admin.html.");
    throw Error("The admin service is unavailable. The store backend needs to be connected before you can sign in.");
  }
  if (!res.ok) throw Error(b.error || "Unable to complete this action.");
  return b;
}
function toast(msg) {
  clearTimeout(toastTimer);
  const e = $("#admin-toast");
  e.textContent = msg;
  e.hidden = false;
  toastTimer = setTimeout(() => (e.hidden = true), 4500);
}
function errorHTML(e) {
  return `<div class="admin-error" role="alert">${esc(e.message)}<a class="admin-login-return" href="/">Back to the 3Pees website</a></div>`;
}
function dialog(html) {
  document.body.classList.remove("receipt-open");
  $("#dialog-content").innerHTML = html;
  labelTables();
  $("#admin-dialog").showModal();
}
function closeDialog() {
  document.body.classList.remove("receipt-open");
  $("#admin-dialog").close();
}
async function load() {
  const invite = new URLSearchParams(location.hash.slice(1));
  const inviteToken = invite.get("access_token");
  if (inviteToken && invite.get("type") === "invite") {
    history.replaceState(null, "", location.pathname + location.search);
    document.body.classList.remove("admin-loading");
    document.body.classList.add("admin-login-mode");
    $(".admin-nav").hidden = true;
    $("#admin-content").innerHTML = `<section class="admin-login-card"><a href="/" class="admin-login-brand" aria-label="Back to 3Pees website"><img class="brand-logo" src="images/threepees-logo.png?v=approved-2" alt="" width="216" height="98"><small>STORE ACCESS</small></a><div class="eyebrow">Complete your invitation</div><h1>Set your password.</h1><p class="admin-login-copy">Create a secure password for your 3Pees staff account.</p><form id="staff-password-form" class="admin-login-form"><div class="form-grid"><label>Password<input name="password" type="password" autocomplete="new-password" minlength="8" maxlength="256" required></label><label>Confirm password<input name="confirm_password" type="password" autocomplete="new-password" minlength="8" maxlength="256" required></label></div><button class="btn green" type="submit">Set password</button><p role="alert"></p></form><a class="admin-login-return" href="/">← Back to the 3Pees website</a></section>`;
    $("#staff-password-form").addEventListener("submit", async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const password = new FormData(form).get("password");
      const alert = form.querySelector("[role=alert]");
      const button = form.querySelector("button");
      if (password !== new FormData(form).get("confirm_password")) {
        alert.textContent = "Those passwords do not match.";
        return;
      }
      button.disabled = true;
      try {
        await api("/api/staff-setup", { method: "POST", data: { access_token: inviteToken, password } });
        location.reload();
      } catch (error) {
        alert.textContent = error.message;
        button.disabled = false;
      }
    });
    return;
  }
  const b = await api("/api/session");
  if (!b.admin) {
    document.body.classList.remove("admin-loading");
    document.body.classList.add("admin-login-mode");
    $(".admin-nav").hidden = true;
    $("#admin-content").innerHTML = `<section class="admin-login-card" aria-labelledby="admin-signin-heading">
      <a href="/" class="admin-login-brand" aria-label="Back to 3Pees website"><img class="brand-logo" src="images/threepees-logo.png?v=approved-2" alt="" width="216" height="98"><small>STORE ACCESS</small></a>
      <div class="eyebrow">Private administration</div><h1 id="admin-signin-heading">Welcome back.</h1>
      <p class="admin-login-copy">Sign in with your authorized store account to manage 3Pees.</p>
      <form id="owner-login" class="admin-login-form" aria-label="Store administrator sign in">
        <div class="form-grid"><label>Email address<input name="email" type="email" autocomplete="username" required></label>
        <label>Password<input name="password" type="password" autocomplete="current-password" required></label></div>
        <button class="btn green" type="submit">Sign in securely</button>
        <p role="alert" aria-live="polite"></p>
      </form><a class="admin-login-return" href="/">← Back to the 3Pees website</a></section>`;
    $("#owner-login").addEventListener("submit", async event => {
      event.preventDefault();
      const form = event.currentTarget;
      const button = form.querySelector("button");
      button.disabled = true;
      try {
        await api("/api/login", { method: "POST", data: Object.fromEntries(new FormData(form)) });
        location.reload();
      } catch (error) {
        form.querySelector("[role=alert]").textContent = error.message;
        button.disabled = false;
      }
    });
    return;
  }
  state.authenticated = true;
  document.body.classList.remove("admin-loading", "admin-login-mode");
  $(".admin-nav").hidden = false;
  state.owner = !!b.owner;
  const [p, m, o, r, s, announcements, overview] = await Promise.all([
    api("/api/admin/products"),
    api("/api/admin/media"),
    api("/api/admin/orders"),
    api("/api/admin/recipes"),
    state.owner ? api("/api/admin/staff") : Promise.resolve({ staff: [] }),
    api("/api/admin/site-settings").catch(() => ({ announcementsEnabled: false })),
    api("/api/admin/overview").catch(() => null),
  ]);
  state.products = p.products;
  state.media = m.media;
  state.orders = o.orders;
  state.recipes = r.recipes;
  state.staff = s.staff;
  state.announcementsEnabled = announcements.announcementsEnabled === true;
  state.emailNotifications = announcements.emailNotifications || null;
  state.overview = overview;
  state.salesReport = null;
  state.salesError = "";
  state.announcements = Array.isArray(announcements.announcements) ? announcements.announcements : [];
  state.deliveryAreas = Array.isArray(announcements.deliveryAreas) ? announcements.deliveryAreas : [];
  state.openingHours = Array.isArray(announcements.openingHours) ? announcements.openingHours : [];
  state.pickupInstructions = announcements.pickupInstructions || "";
  render();
}
function title(title, desc) {
  $(".admin-title").innerHTML =
    `<div><div class="eyebrow">Your store, thoughtfully managed</div><h1>${title}</h1><p>${desc}</p></div>`;
}
function setup() {
  return !state.products.length
    ? `<section class="admin-panel setup-card"><div><div class="eyebrow">Let’s set up your catalogue</div><h2>Your store starts with good products.</h2><p>Import approved variants with their listed prices, then enter available stock and publish the products you can sell online.</p></div><button class="btn green" data-action="import-supplied">Import approved catalogue</button></section>`
    : "";
}
function deliverySettingsPanel() {
  const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const areas = state.deliveryAreas.map((item) => `${item.name} | ${(Number(item.fee) / 100).toFixed(2)} | ${item.etaMinutes}`).join("\n");
  const hours = state.openingHours.map((item) => `${weekdays[item.day]} | ${item.closed ? "closed" : item.open + " | " + item.close}`).join("\n");
  return `<section class="admin-panel"><div class="eyebrow">Fulfilment settings</div><h2>Delivery areas and store hours</h2><p>Enter one area per line as <b>Area | fee in naira | estimated minutes</b>. Enter one weekday per line as <b>Monday | 09:00 | 17:00</b>, or use <b>Sunday | closed</b>. Times use Africa/Lagos.</p><form id="delivery-settings-form" class="form-grid"><label class="full">Delivery areas<textarea name="delivery_areas" rows="6" aria-describedby="delivery-settings-help">${esc(areas)}</textarea></label><label class="full">Weekly opening hours<textarea name="opening_hours" rows="7">${esc(hours)}</textarea></label><label class="full">Pickup instructions<textarea name="pickup_instructions" rows="3" maxlength="500" placeholder="Pickup location and instructions">${esc(state.pickupInstructions)}</textarea></label><p class="form-note full" id="delivery-settings-help">Leave an area out to stop offering delivery there. An empty opening-hours list leaves online ordering open at all times until you set a schedule.</p><div class="dialog-actions full"><button class="btn green" type="submit">Save delivery settings</button><p class="form-note" id="delivery-settings-status" role="status"></p></div></form></section>`;
}
function orderStageLabel(order, status = order.status) {
  if (status === "cancelled") return "Cancelled";
  if (status === "new") return order.payment_status === "paid" ? "Paid" : "Awaiting payment";
  if (status === "confirmed") return "Paid";
  if (status === "processing") return "Preparing";
  if (status === "dispatched") return order.fulfillment_mode === "pickup" ? "Ready for pickup" : "Out for delivery";
  if (status === "delivered") return "Completed";
  return status;
}
function orderRows(orders) {
  return orders
    .map(
      (o) =>
        `<tr><td><b>${esc(o.id)}</b><br><small>${esc(date(o.created_at))}</small></td><td>${esc(o.customer_name)}<br><small>${esc(o.fulfillment_mode === "pickup" ? "Pickup" : o.area)}</small></td><td>${money(o.subtotal + o.delivery)}</td><td>${pill(o.payment_status === "paid" ? "paid" : "Awaiting payment")}${o.transfer_reported && o.payment_status !== "paid" ? '<br><span class="transfer-reported-badge">Transfer reported</span>' : ""}</td><td>${pill(orderStageLabel(o))}</td><td><button class="table-action" data-order="${esc(o.id)}">View order</button></td></tr>`,
    )
    .join("");
}
function ordersTable(orders) {
  return orders.length
    ? `<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Payment</th><th>Fulfilment</th><th>Manage</th></tr></thead><tbody>${orderRows(orders)}</tbody></table></div>`
    : '<div class="admin-empty"><h3>No orders here yet.</h3><p>Submitted customer orders will appear here. You can also create an order through checkout.</p><a class="btn outline" href="/shop.html" target="_blank" rel="noopener">Open the shop</a></div>';
}
const defaultAnnouncements = [
  { label: "Glovo", copy: "Your pantry favourites, without the grocery run.", action: "Shop on Glovo", href: "https://glovoapp.com/ng/en/lagos/" },
  { label: "Mall Availability", copy: "On your next grocery run, look out for 3Pees.", action: "Find a Store", href: "index.html#find-in-stores" },
  { label: "B2B Orders", copy: "You run the kitchen. We’ll handle the pastries.", action: "Explore business supply", href: "business.html" },
];
function announcementFields(entry = {}) {
  return `<div class="announcement-fields form-grid">
    <label>Label<input name="label" required maxlength="60" value="${esc(entry.label || "")}"></label>
    <label>Button text<input name="action" required maxlength="40" value="${esc(entry.action || "")}"></label>
    <label class="full">Announcement<textarea name="copy" required maxlength="200">${esc(entry.copy || "")}</textarea></label>
    <label class="full">Link<input name="href" required maxlength="500" placeholder="https://… or shop.html" value="${esc(entry.href || "")}"></label>
    <button type="button" class="btn outline" data-remove-announcement>Remove slide</button>
  </div>`;
}
function announcementEditor() {
  const entries = state.announcements?.length ? state.announcements : defaultAnnouncements;
  return `<section class="admin-panel"><h2>Edit announcements</h2><p>Save your slides, then turn the announcement bar on when ready.</p>
    <form id="announcement-form"><div data-announcement-list>${entries.map(announcementFields).join("")}</div>
    <div class="dialog-actions"><button type="button" class="btn outline" data-add-announcement>Add slide</button><button type="submit" class="btn green">Save announcements</button></div>
    <p id="announcement-status" role="status"></p></form></section>`;
}
document.addEventListener("click", (event) => {
  if (event.target.closest("[data-add-announcement]")) {
    const list = $("#announcement-form [data-announcement-list]");
    if (list.children.length < 10) list.insertAdjacentHTML("beforeend", announcementFields());
    else $("#announcement-status").textContent = "You can add up to 10 slides.";
  }
  const remove = event.target.closest("[data-remove-announcement]");
  if (remove) remove.closest(".announcement-fields").remove();
});
document.addEventListener("submit", async (event) => {
  const form = event.target.closest("#announcement-form");
  if (!form) return;
  event.preventDefault();
  const button = form.querySelector('[type="submit"]'), status = $("#announcement-status");
  const announcements = [...form.querySelectorAll(".announcement-fields")].map(row =>
    Object.fromEntries([...row.querySelectorAll("[name]")].map(input => [input.name, input.value.trim()])));
  if (!announcements.length) { status.textContent = "Keep at least one slide."; return; }
  button.disabled = true;
  try {
    const result = await api("/api/admin/site-settings", { method: "PATCH", data: { announcements } });
    state.announcements = result.announcements;
    status.textContent = "Announcements saved.";
  } catch (error) { status.textContent = error.message; }
  finally { button.disabled = false; }
});
function announcementsView() {
  title("Storefront announcements.", "Manage the slides shown on your storefront.");
  return `<section class="admin-panel announcement-settings"><div><div class="eyebrow">Storefront visibility</div><h2>Announcement bar</h2><p>The announcement bar is currently <b>${state.announcementsEnabled ? "visible" : "hidden"}</b> on the storefront.</p></div><button type="button" class="btn ${state.announcementsEnabled ? "outline" : "green"}" data-action="toggle-announcements" aria-pressed="${state.announcementsEnabled}">${state.announcementsEnabled ? "Turn announcements off" : "Turn announcements on"}</button></section>${announcementEditor()}`;
}
function overview() {
  title("Store overview.", "Sales performance and orders in progress.");
  const published = state.products.filter(p => p.status === "published").sort((a, b) => a.name.localeCompare(b.name));
  const active = state.orders.filter(o => !["delivered", "cancelled"].includes(o.status));
  return `${salesDashboard(state.salesReport, state.salesMonth, state.salesMode, state.salesMetric, state.salesLoading, state.salesError)}
    <section class="admin-panel"><div class="admin-panel-head"><div><div class="eyebrow">Operations</div><h2>Active orders</h2>
    <p>${state.overview?.activeOrders ?? active.length} awaiting payment or fulfilment</p></div><button class="btn outline" data-view="orders">All orders</button></div>
    ${ordersTable(state.overview?.orders ?? active.slice(0, 10))}</section>
    <details class="admin-panel sales-inventory"><summary>Published product prices <span>${published.length} products</span></summary>
    <div class="admin-panel-head"><p>Current catalogue prices and stock.</p><button class="btn outline" data-view="products">Manage products</button></div>
    ${published.length ? `<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Product</th><th>Size</th><th>Price</th><th>Stock</th></tr></thead><tbody>${published.map(p => `<tr><td>${esc(p.name)}</td><td>${esc(p.size)}</td><td>${money(p.price)}</td><td>${p.stock}</td></tr>`).join("")}</tbody></table></div>` : "<p>No published products yet.</p>"}</details>
    ${state.emailNotifications ? `<p class="sales-footnote">${state.emailNotifications.configured ? "Order email notifications configured for " + esc(state.emailNotifications.recipient) : "Order email notifications need Resend configuration."}</p>` : ""}`;
}
let salesRequest = 0;
async function loadSalesReport() {
  const request = ++salesRequest, month = state.salesMonth;
  state.salesLoading = true;
  try {
    const report = await api("/api/admin/sales-report?month=" + encodeURIComponent(month));
    if (request !== salesRequest) return;
    state.salesReport = report;
    state.salesError = "";
  } catch (error) {
    if (request !== salesRequest) return;
    state.salesError = error.message;
  } finally {
    if (request === salesRequest) {
      state.salesLoading = false;
      if (state.view === "overview") render();
    }
  }
}
function selectSalesMonth(month) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month) || month < "2000-01" || month > salesCurrentMonth() || month === state.salesMonth) return;
  state.salesMonth = month;
  state.salesReport = null;
  state.salesError = "";
  state.salesLoading = false;
  render();
}
document.addEventListener("change", event => {
  if (event.target.matches("[data-sales-month]")) selectSalesMonth(event.target.value);
});
document.addEventListener("click", event => {
  const step = event.target.closest("[data-sales-step]");
  if (step) return selectSalesMonth(salesShiftMonth(state.salesMonth, Number(step.dataset.salesStep)));
  if (event.target.closest("[data-sales-retry]")) { state.salesError = ""; render(); return; }
  const mode = event.target.closest("[data-sales-mode]");
  const metric = event.target.closest("[data-sales-metric]");
  if (mode) { state.salesMode = mode.dataset.salesMode; render(); }
  else if (metric) { state.salesMetric = metric.dataset.salesMetric; render(); }
});
document.addEventListener("click", async event => {
  const button = event.target.closest("[data-email-sales-report]");
  if (!button) return;
  button.disabled = true;
  try {
    const result = await api("/api/admin/sales-report/email", {
      method: "POST",
      data: { month: button.dataset.emailSalesReport },
    });
    toast("Monthly report emailed to " + result.recipient + ".");
  } catch (error) {
    toast(error.message);
  } finally {
    button.disabled = false;
  }
});
function showSalesPoint(event) {
  const point = event.target.closest("[data-sales-point]");
  if (!point) return;
  const panel = point.closest(".sales-chart-panel");
  panel.querySelector(".sales-chart-readout").textContent = point.dataset.label + " · " + point.dataset.value;
  panel.querySelectorAll(".sales-point").forEach(p => p.classList.toggle("highlight", p === point));
}
document.addEventListener("pointerover", showSalesPoint);
document.addEventListener("focusin", showSalesPoint);
document.addEventListener("click", showSalesPoint);
matchMedia("(max-width: 600px)").addEventListener("change", () => {
  if (state.view === "overview" && state.salesReport) render();
});
function productView() {
  title(
    "Your product catalogue.",
    "Create, draft and publish products. Only published products appear in the shop.",
  );
  return (
    setup() +
    `<section class="admin-panel"><div class="admin-toolbar"><input class="toolbar-search" id="admin-search" type="search" placeholder="Search products…" aria-label="Search products" value="${esc(state.search)}"><div class="toolbar-right"><select id="admin-filter" aria-label="Filter product state"><option value="all">All states</option>${["draft", "published", "archived"].map((x) => `<option ${state.filter === x ? "selected" : ""}>${x}</option>`).join("")}</select><button class="btn outline" data-action="import-supplied">Import approved catalogue</button><button class="btn green" data-action="new-product">Add product +</button></div></div><div id="product-list">${productList()}</div></section>`
  );
}
function productList() {
  const ps = state.products.filter(
    (p) =>
      (state.filter === "all" || p.status === state.filter) &&
      `${p.name} ${cats[p.category]}`
        .toLowerCase()
        .includes(state.search.toLowerCase()),
  );
  return ps.length
    ? `<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>State</th><th>Edit</th></tr></thead><tbody>${ps.map((p) => `<tr><td><div class="product-cell">${p.image ? `<img src="${esc(p.image)}" alt="">` : ""}<div><b>${esc(p.name)}</b><small>${esc(p.size)}</small></div></div></td><td>${esc(cats[p.category])}</td><td>${money(p.price)}</td><td>${p.stock}</td><td>${pill(p.status)}</td><td><button class="table-action" data-product="${esc(p.id)}">Edit</button></td></tr>`).join("")}</tbody></table></div>`
    : '<div class="admin-empty"><h3>Room for something good.</h3><p>No products match this view. Add a product or change the filters.</p><button class="btn outline" data-action="new-product">Add your first product +</button></div>';
}
function recipesView() {
  title("Your recipe book.", "Write a recipe, choose a photo and publish it to the storefront.");
  return `<section class="admin-panel"><div class="admin-toolbar"><input class="toolbar-search" id="admin-search" type="search" placeholder="Search recipes…" aria-label="Search recipes" value="${esc(state.search)}"><div class="toolbar-right"><select id="admin-filter" aria-label="Filter recipe state"><option value="all">All states</option>${["draft", "published"].map((x) => `<option value="${x}" ${state.filter === x ? "selected" : ""}>${x}</option>`).join("")}</select><button class="btn green" data-action="new-recipe">Add recipe +</button></div></div><div id="recipe-list">${recipeList()}</div></section>`;
}
function recipeList() {
  const recipes = state.recipes.filter((recipe) =>
    (state.filter === "all" || recipe.status === state.filter) &&
    `${recipe.title} ${recipe.meta}`.toLowerCase().includes(state.search.toLowerCase()),
  );
  return recipes.length
    ? `<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Recipe</th><th>Details</th><th>State</th><th>Edit</th></tr></thead><tbody>${recipes.map((recipe) => `<tr><td><div class="product-cell">${recipe.image ? `<img src="${esc(recipe.image)}" alt="">` : ""}<div><b>${esc(recipe.title)}</b><small>${esc(recipe.id)}</small></div></div></td><td>${recipe.ingredients.length} ingredients · ${recipe.steps.length} steps</td><td>${pill(recipe.status)}</td><td><button class="table-action" data-recipe="${esc(recipe.id)}">Edit</button></td></tr>`).join("")}</tbody></table></div>`
    : '<div class="admin-empty"><h3>Your next recipe can go here.</h3><p>Add a recipe and publish it to show it on the website.</p><button class="btn outline" data-action="new-recipe">Add your first recipe +</button></div>';
}
function staffView() {
  title("Your team.", "Invite staff to manage the store. You can disable their access at any time.");
  return `<section class="admin-panel"><div class="admin-toolbar"><div><h2>Staff access</h2><p>Invited staff sign in with their own email and password.</p></div><div class="toolbar-right"><button class="btn green" data-action="invite-staff">Invite staff +</button></div></div>${state.staff.length
    ? `<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Name</th><th>Email</th><th>Access</th><th>Added</th><th>Manage</th></tr></thead><tbody>${state.staff.map((member) => `<tr><td>${esc(member.full_name || "Team member")}</td><td>${esc(member.email)}</td><td>${pill(member.status)}</td><td>${esc(new Date(member.created_at).toLocaleDateString("en-NG"))}</td><td><button class="table-action" data-staff="${esc(member.user_id)}" data-status="${member.status === "active" ? "disabled" : "active"}">${member.status === "active" ? "Disable access" : "Restore access"}</button></td></tr>`).join("")}</tbody></table></div>`
    : '<div class="admin-empty"><h3>No staff accounts yet.</h3><p>Invite a trusted team member to give them their own dashboard sign-in.</p></div>'}</section>`;
}
const recipeImageChoices = [
  ["Party jollof rice", "images/recipe-party-jollof.webp"],
  ["Asun rice", "images/recipe-asun-rice.webp"],
  ["Moi moi", "images/recipe-moi-moi.webp"],
  ["Puff puff", "images/recipe-puff-puff.webp"],
  ["Banana oat pancakes", "images/recipe-banana-oat-pancakes.webp"],
  ["Gizdodo", "images/recipe-gizdodo.webp"],
  ["Oat swallow", "images/recipe-oat-swallow.webp"],
];
function editRecipe(id) {
  const recipe = state.recipes.find((item) => item.id === id) || {
    title: "", image: "", image_alt: "", meta: "", intro: "", ingredients: [],
    steps: [], productIds: [], reference: null, status: "draft",
  };
  const mediaChoices = state.media.filter((image) => image.status === "published").map((image) => [image.alt || image.filename, image.url]);
  const choices = [...new Map([...recipeImageChoices, ...mediaChoices].map(([label, value]) => [value, [label, value]])).values()];
  dialog(`<div class="eyebrow">Recipe editor</div><h2>${id ? "Edit this recipe." : "Add a recipe."}</h2><p class="dialog-intro">Add one ingredient or method step per line. Draft recipes stay out of the storefront.</p><form id="recipe-form"><div class="form-grid"><label class="full">Recipe title<input name="title" value="${esc(recipe.title)}" required maxlength="160"></label><label>Recipe photo<select name="image" required><option value="">Choose a photo</option>${choices.map(([label, value]) => `<option value="${esc(value)}" ${recipe.image === value ? "selected" : ""}>${esc(label)}</option>`).join("")}</select></label><label>Photo description<input name="image_alt" value="${esc(recipe.imageAlt || recipe.image_alt || "")}" maxlength="300" placeholder="Describe the finished dish"></label><label>Time and servings<input name="meta" value="${esc(recipe.meta)}" maxlength="120" placeholder="40 mins · Serves 4"></label><label>Linked products<select name="product_ids" multiple size="4" aria-describedby="recipe-products-help">${state.products.filter((product) => product.status === "published").map((product) => `<option value="${esc(product.id)}" ${(recipe.productIds || []).includes(product.id) ? "selected" : ""}>${esc(product.name)}</option>`).join("")}</select><small id="recipe-products-help">Use Ctrl or Command to select more than one.</small></label><label class="full">Short introduction<textarea name="intro" rows="3" maxlength="1500" required>${esc(recipe.intro)}</textarea></label><label class="full">Ingredients<textarea name="ingredients" rows="7" required>${esc((recipe.ingredients || []).join("\n"))}</textarea></label><label class="full">Method steps<textarea name="steps" rows="7" required>${esc((recipe.steps || []).join("\n"))}</textarea></label><label>Source name<input name="reference_name" value="${esc(recipe.reference?.name || "")}" maxlength="160"></label><label>Source URL<input name="reference_url" type="url" value="${esc(recipe.reference?.url || "")}" maxlength="500"></label><label>Publishing state<select name="status"><option value="draft" ${recipe.status === "draft" ? "selected" : ""}>Draft</option><option value="published" ${recipe.status === "published" ? "selected" : ""}>Published</option></select></label></div><div class="dialog-actions">${id ? '<button type="button" class="danger-button" id="delete-recipe">Delete recipe</button>' : '<span class="form-note">Published recipes appear on the website.</span>'}<button class="btn green" type="submit">Save recipe</button></div></form>`);
  $("#recipe-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    saveForm(form, async () => {
      const fd = new FormData(form);
      const data = Object.fromEntries(fd);
      if (id) data.id = id;
      else {
        const base = data.title.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
        let candidate = base;
        let suffix = 2;
        while (state.recipes.some((recipe) => recipe.id === candidate)) candidate = `${base}-${suffix++}`;
        data.id = candidate;
      }
      data.ingredients = String(data.ingredients).split("\n").map((line) => line.trim()).filter(Boolean);
      data.steps = String(data.steps).split("\n").map((line) => line.trim()).filter(Boolean);
      data.product_ids = fd.getAll("product_ids");
      await api("/api/admin/recipes", { method: "POST", data });
      toast("Recipe saved.");
    });
  });
  $("#delete-recipe")?.addEventListener("click", async () => {
    if (!confirm("Delete this recipe permanently?")) return;
    try {
      await api("/api/admin/recipes/" + encodeURIComponent(id), { method: "DELETE" });
      closeDialog();
      await load();
      toast("Recipe deleted.");
    } catch (error) { formError($("#recipe-form"), error.message); }
  });
}
function inviteStaff() {
  dialog(`<div class="eyebrow">Team access</div><h2>Invite a staff member.</h2><p class="dialog-intro">Supabase will email them a secure link to finish setting up their sign-in.</p><form id="staff-form"><div class="form-grid"><label>Full name<input name="full_name" maxlength="120" autocomplete="name"></label><label>Email address<input name="email" type="email" required maxlength="254" autocomplete="email"></label></div><p class="form-note">Staff accounts can manage products, images, orders and recipes. Only the owner can invite or disable staff.</p><div class="dialog-actions"><button class="btn green" type="submit">Send invitation</button></div></form>`);
  $("#staff-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    saveForm(form, async () => {
      await api("/api/admin/staff", { method: "POST", data: Object.fromEntries(new FormData(form)) });
      toast("Staff invitation sent.");
    });
  });
}
function mediaView() {
  title(
    "Your image library.",
    "Upload food and product photography, then choose what is ready to publish.",
  );
  return `<section class="admin-panel"><div class="upload-drop" id="upload-drop"><h3>Make room for something beautiful.</h3><p>Choose or drop images here. JPG, PNG or WebP · up to 4 MB each.<br>New uploads are saved as drafts and stay private.</p><input type="file" id="upload-images" accept="image/jpeg,image/png,image/webp" multiple aria-label="Upload images"><div id="upload-progress" class="upload-progress" role="status"></div></div><div class="admin-toolbar"><input class="toolbar-search" id="admin-search" type="search" placeholder="Search image names…" aria-label="Search images" value="${esc(state.search)}"><select id="admin-filter" aria-label="Filter images"><option value="all">All images</option><option value="draft" ${state.filter === "draft" ? "selected" : ""}>Draft images</option><option value="published" ${state.filter === "published" ? "selected" : ""}>Published images</option></select></div><div id="media-list">${mediaList()}</div></section>`;
}
function mediaList() {
  const ms = state.media.filter(
    (m) =>
      (state.filter === "all" || state.filter === m.status) &&
      `${m.filename} ${m.alt}`
        .toLowerCase()
        .includes(state.search.toLowerCase()),
  );
  return ms.length
    ? `<div class="media-grid">${ms.map((m) => `<article class="media-card"><button data-media="${m.id}" aria-label="Edit ${esc(m.filename)}"><img src="${m.url}" alt="${esc(m.alt || m.filename)}" loading="lazy"></button><div><p title="${esc(m.filename)}">${esc(m.filename)}</p><div class="media-meta">${pill(m.status)}<small>${(m.bytes / 1024).toFixed(0)} KB</small></div><button class="table-action" data-media="${m.id}" style="margin-top:12px">Manage image</button></div></article>`).join("")}</div>`
    : '<div class="admin-empty"><h3>Your next image belongs here.</h3><p>Upload photography or adjust your filters to see your images.</p></div>';
}
function ordersView() {
  title(
    "Every order, in view.",
    "Review customer details, record offline payments and update fulfilment.",
  );
  return `<section class="admin-panel"><div class="admin-toolbar"><input class="toolbar-search" id="admin-search" type="search" placeholder="Search order, customer or area…" aria-label="Search orders" value="${esc(state.search)}"><div class="toolbar-right"><select id="admin-filter" aria-label="Filter orders"><option value="all">All statuses</option>${["new", "confirmed", "processing", "dispatched", "delivered", "cancelled"].map((x) => `<option ${state.filter === x ? "selected" : ""}>${x}</option>`).join("")}</select><a class="btn green" href="/shop.html" target="_blank" rel="noopener">Create an order</a></div></div><p style="margin:-6px 0 18px;font-size:.875rem">Showing up to the latest 200 orders. Create an order by adding products to the basket and checking out with your customer’s details.</p><div id="orders-list">${ordersList()}</div></section>`;
}
function ordersList() {
  const os = state.orders.filter(
    (o) =>
      (state.filter === "all" || state.filter === o.status) &&
      `${o.id} ${o.customer_name} ${o.email} ${o.area}`
        .toLowerCase()
        .includes(state.search.toLowerCase()),
  );
  return ordersTable(os);
}
function render() {
  $(".owner-badge").textContent = state.owner ? "Owner access" : "Staff access";
  const staffTab = $('.admin-nav [data-view="staff"]');
  if (staffTab) staffTab.hidden = !state.owner;
  document.querySelectorAll(".admin-nav [data-view]").forEach((b) => {
    b.classList.toggle("selected", b.dataset.view === state.view);
    b.setAttribute(
      "aria-current",
      b.dataset.view === state.view ? "page" : "false",
    );
  });
  $("#admin-content").innerHTML = {
    overview,
    products: productView,
    media: mediaView,
    orders: ordersView,
    announcements: announcementsView,
    recipes: recipesView,
    staff: staffView,
  }[state.view]();
  if (state.view === "media") setupUpload();
  labelTables();
  if (state.view === "overview" && !state.salesReport && !state.salesLoading && !state.salesError) loadSalesReport();
}
function refreshList() {
  const target = {
    products: ["#product-list", productList],
    media: ["#media-list", mediaList],
    orders: ["#orders-list", ordersList],
    recipes: ["#recipe-list", recipeList],
  }[state.view];
  if (target) $(target[0]).innerHTML = target[1]();
  labelTables();
}
function formError(form, msg) {
  let e = form.querySelector(".form-error");
  if (!e) {
    e = document.createElement("div");
    e.className = "form-error";
    e.setAttribute("role", "alert");
    form.append(e);
  }
  e.textContent = msg;
  e.scrollIntoView({ block: "nearest" });
}
async function saveForm(form, task) {
  const button = form.querySelector('[type="submit"]');
  button.disabled = true;
  try {
    await task();
    closeDialog();
    await load();
  } catch (e) {
    formError(form, e.message);
  } finally {
    button.disabled = false;
  }
}
function variantEditorRow(variant = {}) {
  return `<div class="variant-editor-row" data-variant-row>
    <label>Size<input data-variant-size required maxlength="80" placeholder="e.g. 500 g" value="${esc(variant.size || "")}"></label>
    <label>Price (₦)<input data-variant-price required type="number" min="0" max="1000000" step="0.01" value="${variant.price ?? ""}"></label>
    <label>Stock<input data-variant-stock required type="number" min="0" max="1000000" step="1" value="${variant.stock ?? 0}"></label>
    <label>State<select data-variant-status>${["draft", "published", "archived"].map(status => `<option value="${status}" ${(variant.status || "draft") === status ? "selected" : ""}>${status}</option>`).join("")}</select></label>
    ${variant.id ? "" : '<button type="button" class="btn outline" data-remove-variant>Remove</button>'}
  </div>`;
}
function editProduct(id) {
  let p = state.products.find((x) => x.id === id) || {
    name: "",
    category: 0,
    size: "",
    price: 0,
    stock: 5,
    status: "draft",
    image: "",
    lead: "",
    description: "",
    ingredients: "",
    storage: "",
    family: "",
    casePack: "",
  };
  const family = p.family || p.id || crypto.randomUUID();
  const otherVariants = p.id ? state.products.filter(item => item.id !== p.id && (item.family || item.id) === family) : [];
  const hasCurrentPhoto = builtinImages.some(({ value }) => value === p.image);
  const photoOptions = !hasCurrentPhoto && /^(images|assets)\//.test(p.image)
    ? [{ label: "Current product photo", value: p.image }, ...builtinImages]
    : builtinImages;
  dialog(
    `<div class="eyebrow">Product editor</div><h2>${p.id ? "A little polish." : "Add something good."}</h2><p class="dialog-intro">Confirm product details and allergens before publishing. Prices are in Nigerian naira.</p><form id="product-form"><div class="editor-image"><img id="product-image-preview" src="${esc(p.image || "images/white-flour.png")}" alt="Product image preview"><label>Product photograph<select name="image" id="product-image-select"><option value="">No image selected</option><optgroup label="3Pees Packaging & Products">${photoOptions.map((b) => `<option value="${esc(b.value)}" ${p.image === b.value ? "selected" : ""}>${esc(b.label)}</option>`).join("")}</optgroup><optgroup label="Your uploaded images">${state.media.map((m) => `<option value="${m.url}" ${p.image === m.url ? "selected" : ""}>${esc(m.filename)} · ${m.status}</option>`).join("")}</optgroup></select></label><div style="margin-top:8px;display:flex;align-items:center;gap:10px;"><label class="btn outline" style="padding:6px 14px;font-size:0.875rem;cursor:pointer;"><span>📷 Upload photo from device</span><input type="file" id="product-file-upload" accept="image/jpeg,image/png,image/webp" style="display:none"></label><span id="product-file-upload-status" style="font-size:0.85rem;color:var(--muted)"></span></div></div><div class="form-grid"><label class="full">Product name<input name="name" value="${esc(p.name)}" required maxlength="120"></label><label>Category<select name="category">${cats.map((c, i) => `<option value="${i}" ${p.category === i ? "selected" : ""}>${c}</option>`).join("")}</select></label><label>Pack size<input name="size" value="${esc(p.size)}" required maxlength="80" placeholder="e.g. 500 g"></label><label>Price (₦)<input name="price" type="number" value="${p.price}" step="0.01" min="0" max="1000000" required></label><label>Available stock<input name="stock" type="number" value="${p.stock}" step="1" min="0" max="1000000" required></label><label>Units per full pack (optional)<input name="case_pack" type="number" value="${p.casePack || ""}" step="1" min="1" max="10000" placeholder="e.g. 40 for wholesale packs"></label><div class="full variant-editor"><h3>Additional sizes</h3><p class="form-note">The size above is the first option. Add more sizes with their own price and stock.</p><div data-variant-list>${otherVariants.map(variantEditorRow).join("")}</div><button type="button" class="btn outline" data-add-variant>Add size</button>
    <label>Link an existing product as a size<select data-link-variant><option value="">Select an existing product</option>${state.products.filter(item => item.id !== p.id && !otherVariants.some(v => v.id === item.id) && !state.products.some(v => v.id !== item.id && v.family && v.family === (item.family || item.id))).map(item => `<option value="${esc(item.id)}">${esc(item.name)} · ${esc(item.size)}</option>`).join("")}</select></label></div><label class="full">Short card summary<input name="lead" value="${esc(p.lead || "")}" maxlength="300" placeholder="One-line summary shown on shop cards"></label><label class="full">Description<textarea name="description" maxlength="3000">${esc(p.description)}</textarea></label><label class="full">Ingredients & allergens<textarea name="ingredients" maxlength="2000">${esc(p.ingredients)}</textarea></label><label class="full">Storage instructions<textarea name="storage" maxlength="1000">${esc(p.storage)}</textarea></label><label class="full">Publishing state<select name="status">${["draft", "published", "archived"].map((x) => `<option ${p.status === x ? "selected" : ""}>${x}</option>`).join("")}</select></label></div><div class="dialog-actions">${p.id ? `<button type="button" class="danger-button" id="delete-product">Delete product</button>` : '<span class="form-note">Draft products cannot be purchased.</span>'}<button class="btn green" type="submit">Save product</button></div></form>`,
  );
  $("#product-image-select").addEventListener(
    "change",
    (e) =>
      ($("#product-image-preview").src = e.target.value || "images/white-flour.png"),
  );
  $("#product-file-upload")?.addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const status = $("#product-file-upload-status");
    status.textContent = "Uploading image…";
    try {
      const m = await api("/api/admin/media", {
        method: "POST",
        raw: file,
        headers: {
          "Content-Type": file.type,
          "X-Filename": encodeURIComponent(file.name),
          "X-Alt": encodeURIComponent(file.name.replace(/\.[^.]+$/, "")),
        },
      });
      await api("/api/admin/media/" + m.id, {
        method: "PATCH",
        data: { status: "published", alt: file.name },
      });
      const select = $("#product-image-select");
      const opt = document.createElement("option");
      opt.value = "/media/" + m.id;
      opt.textContent = file.name + " · published";
      opt.selected = true;
      select.prepend(opt);
      select.value = "/media/" + m.id;
      $("#product-image-preview").src = "/media/" + m.id;
      status.textContent = "✓ Uploaded & attached!";
      toast("Image uploaded & attached to product!");
    } catch (err) {
      status.textContent = "Upload failed: " + err.message;
    }
  });
  const form = $("#product-form");
  const variantRecords = [...otherVariants];
  form.querySelector("[data-add-variant]").addEventListener("click", () => {
    form.querySelector("[data-variant-list]").insertAdjacentHTML("beforeend", variantEditorRow({ status: form.elements.status.value }));
    variantRecords.push(null);
  });
  const linkVariant = form.querySelector("[data-link-variant]");
  linkVariant.addEventListener("change", () => {
    const record = state.products.find(item => item.id === linkVariant.value);
    if (!record) return;
    form.querySelector("[data-variant-list]").insertAdjacentHTML("beforeend", variantEditorRow(record));
    variantRecords.push(record);
    linkVariant.querySelector(`option[value="${CSS.escape(record.id)}"]`)?.remove();
    linkVariant.value = "";
  });
  form.addEventListener("click", event => {
    const remove = event.target.closest("[data-remove-variant]");
    if (!remove) return;
    const row = remove.closest("[data-variant-row]");
    const index = [...form.querySelectorAll("[data-variant-row]")].indexOf(row);
    variantRecords.splice(index, 1);
    row.remove();
  });
  form.addEventListener("submit", event => {
    event.preventDefault();
    saveForm(form, async () => {
      const fd = Object.fromEntries(new FormData(form));
      const rows = [...form.querySelectorAll("[data-variant-row]")];
      const sizes = [fd.size, ...rows.map(row => row.querySelector("[data-variant-size]").value)];
      if (new Set(sizes.map(size => size.trim().toLowerCase())).size !== sizes.length)
        throw Error("Each size must be unique.");
      const shared = { ...fd, family, category: Number(fd.category), case_pack: fd.case_pack ? Number(fd.case_pack) : null };
      const saveVariant = async (record, fields) => {
        const result = await api("/api/admin/products", {
          method: "POST",
          data: { ...shared, ...fields, ...(record?.id ? { id: record.id, updated_at: record.updated_at, original_stock: record.stock } : {}) },
        });
        return { ...record, ...fields, id: result.id, updated_at: result.updated_at };
      };
      p = await saveVariant(p, { size: fd.size, price: Number(fd.price), stock: Number(fd.stock), status: fd.status });
      for (let index = 0; index < rows.length; index++) {
        const row = rows[index], record = variantRecords[index];
        variantRecords[index] = await saveVariant(record, {
          size: row.querySelector("[data-variant-size]").value.trim(),
          price: Number(row.querySelector("[data-variant-price]").value),
          stock: Number(row.querySelector("[data-variant-stock]").value),
          status: row.querySelector("[data-variant-status]").value,
          ...(record?.image ? { image: record.image } : {}),
        });
        row.querySelector("[data-remove-variant]")?.remove();
      }
      toast("Product and sizes saved.");
    });
  });
  $("#delete-product")?.addEventListener("click", async () => {
    if (
      !confirm(
        "Delete this product permanently? Products attached to orders must be archived instead.",
      )
    )
      return;
    try {
      await api("/api/admin/products/" + encodeURIComponent(p.id), {
        method: "DELETE",
      });
      closeDialog();
      await load();
      toast("Product deleted.");
    } catch (e) {
      formError($("#product-form"), e.message);
    }
  });
}
function editMedia(id) {
  const m = state.media.find((x) => x.id === id);
  if (!m) return;
  dialog(
    `<div class="eyebrow">Image details</div><h2>A picture with a purpose.</h2><p class="dialog-intro">${esc(m.filename)} · ${(m.bytes / 1024).toFixed(0)} KB</p><img class="media-preview" src="${m.url}" alt="${esc(m.alt || m.filename)}"><form id="media-form"><div class="form-grid"><label class="full">Image description / alt text<input name="alt" value="${esc(m.alt)}" maxlength="300" placeholder="Describe the photo for people using screen readers"></label><label class="full">Visibility<select name="status"><option value="draft" ${m.status === "draft" ? "selected" : ""}>Draft — administrator only</option><option value="published" ${m.status === "published" ? "selected" : ""}>Published — available for the storefront</option></select></label></div><p class="form-note">An image used by a published product must remain published. Remove an image from all products before deleting it.</p><div class="dialog-actions"><button class="danger-button" id="delete-media" type="button">Delete image permanently</button><button class="btn green" type="submit">Save image</button></div></form>`,
  );
  $("#media-form").addEventListener("submit", (e) => {
    e.preventDefault();
    saveForm(e.currentTarget, async () => {
      await api("/api/admin/media/" + id, {
        method: "PATCH",
        data: Object.fromEntries(new FormData(e.currentTarget)),
      });
      toast("Image updated.");
    });
  });
  $("#delete-media").addEventListener("click", async () => {
    if (!confirm("Permanently delete this image? This cannot be undone."))
      return;
    try {
      await api("/api/admin/media/" + id, { method: "DELETE" });
      closeDialog();
      await load();
      toast("Image deleted.");
    } catch (e) {
      formError($("#media-form"), e.message);
    }
  });
}
function setupUpload() {
  const drop = $("#upload-drop");
  $("#upload-images").addEventListener("change", (e) => upload(e.target.files));
  drop.addEventListener("dragover", (e) => {
    e.preventDefault();
    drop.classList.add("dragover");
  });
  drop.addEventListener("dragleave", () => drop.classList.remove("dragover"));
  drop.addEventListener("drop", (e) => {
    e.preventDefault();
    drop.classList.remove("dragover");
    upload(e.dataTransfer.files);
  });
}
let uploading = false;
async function upload(files) {
  if (uploading) return;
  const list = Array.from(files).slice(0, 20);
  if (!list.length) return;
  uploading = true;
  $("#upload-images").disabled = true;
  let done = 0,
    errors = [];
  for (const f of list) {
    if ($("#upload-progress"))
      $("#upload-progress").textContent =
        `Uploading ${done + 1} of ${list.length}: ${f.name}`;
    try {
      if (
        !["image/jpeg", "image/png", "image/webp"].includes(f.type) ||
        f.size > 4 * 1024 * 1024
      )
        throw Error("Use JPG, PNG or WebP up to 4 MB.");
      const bitmap = await createImageBitmap(f);
      if (bitmap.width * bitmap.height > 40000000) {
        bitmap.close();
        throw Error("Image dimensions are too large. Please resize it.");
      }
      bitmap.close();
      await api("/api/admin/media", {
        method: "POST",
        raw: f,
        headers: {
          "Content-Type": f.type,
          "X-Filename": encodeURIComponent(f.name),
          "X-Alt": encodeURIComponent(f.name.replace(/\.[^.]+$/, "")),
        },
      });
      done++;
    } catch (e) {
      errors.push(f.name + ": " + e.message);
    }
  }
  uploading = false;
  try {
    await load();
    const p = $("#upload-progress");
    if (p)
      p.textContent =
        done +
        " image(s) uploaded as drafts." +
        (errors.length ? " " + errors.join(" ") : "");
    toast(done + " images uploaded as drafts.");
  } catch (e) {
    $("#admin-content").innerHTML = errorHTML(e);
  }
}
async function showReceipt(id, sendEmail = false) {
  const { receipt: r, emailSent } = await api("/api/admin/orders/" + encodeURIComponent(id) + "/receipt", {
    method: "POST", data: { sendEmail },
  });
  dialog(`<article id="receipt-preview" class="receipt"><header class="receipt-header"><div><span class="eyebrow">Three Pees Foods</span><h2>Payment receipt</h2></div><strong class="receipt-paid">PAID</strong></header>
    <dl class="receipt-meta"><div><dt>Receipt number</dt><dd>${esc(r.number)}</dd></div><div><dt>Issued</dt><dd>${esc(date(r.issued_at))}</dd></div><div><dt>Order reference</dt><dd>${esc(r.order_id)}</dd></div><div><dt>Customer</dt><dd>${esc(r.customer_name)}<br>${esc(r.email)}</dd></div></dl>
    <table class="receipt-items"><thead><tr><th>Item</th><th>Qty</th><th>Unit price</th><th>Amount</th></tr></thead><tbody>${r.items.map(i => `<tr><td>${esc(i.name)}<br><small>${esc(i.size)}</small></td><td>${i.quantity}</td><td>${money(i.price)}</td><td>${money(i.price * i.quantity)}</td></tr>`).join("")}</tbody></table>
    <dl class="receipt-totals"><div><dt>Products</dt><dd>${money(r.subtotal)}</dd></div><div><dt>Delivery</dt><dd>${money(r.delivery)}</dd></div><div class="receipt-total"><dt>Total paid</dt><dd>${money(r.total)}</dd></div></dl>
    <p><strong>Payment method:</strong> ${esc(r.payment_method)}<br><strong>Payment reference:</strong> ${esc(r.payment_reference)}</p><p>Thank you for choosing Three Pees Foods.</p>
    <p role="status">${sendEmail ? emailSent ? "Receipt emailed to the customer." : "Receipt created, but email could not be sent. Check your email configuration and retry." : ""}</p>
    <div class="receipt-actions"><button class="btn outline" type="button" data-email-receipt="${esc(id)}">Email receipt</button><button class="btn green" type="button" data-print-receipt>Print / Save as PDF</button><button class="btn outline" type="button" data-order="${esc(id)}">Back to order</button></div></article>`);
  document.body.classList.add("receipt-open");
}
async function editOrder(id) {
  try {
    const { order: o, items, events } = await api("/api/admin/orders/" + encodeURIComponent(id));
    const paid = o.payment_status === "paid";
    const closed = ["delivered", "cancelled"].includes(o.status);
    const dispatched = o.status === "dispatched" || o.status === "delivered";
    const pickup = o.fulfillment_mode === "pickup";
    dialog(
      `<div class="eyebrow">Order details</div><h2>${esc(o.id)}</h2>
      <p class="dialog-intro">Received ${esc(date(o.created_at))} · ${pill(orderStageLabel(o))}</p>
      <div class="order-detail-grid"><div class="detail-box"><h3>Customer</h3><p>${esc(o.customer_name)}</p><p class="contact-value">${esc(o.email)}</p><p>${esc(o.phone)}</p></div>
      <div class="detail-box"><h3>${pickup ? "Pickup" : "Delivery"}</h3><p>${esc(o.address)}</p><p>${esc(o.area)}</p>${o.landmark ? `<p>Nearest landmark: ${esc(o.landmark)}</p>` : ""}${o.notes ? `<p>${esc(o.notes)}</p>` : ""}</div></div>
      <div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Product</th><th>Quantity</th><th>Line total</th></tr></thead><tbody>${items.map(i => `<tr><td>${esc(i.name)}<br><small>${esc(i.size)}</small></td><td>${i.quantity}</td><td>${money(i.price * i.quantity)}</td></tr>`).join("")}</tbody></table></div>
      <div class="order-totals"><span>Products: <b>${money(o.subtotal)}</b></span><span>Delivery: <b>${money(o.delivery)}</b></span><span>Total: <b>${money(o.subtotal + o.delivery)}</b></span></div>
      <section class="detail-box order-step-panel"><h3>1. Payment confirmation</h3>
      ${paid ? `<p>Payment confirmed. Reference: ${esc(o.payment_reference || "Paystack")}</p>` :
        closed ? "<p>Payment was not confirmed.</p>" :
        o.payment_provider === "paystack" ? "<p>Awaiting automatic Paystack confirmation.</p>" :
        `<p>Verify the bank credit before confirming payment. The customer will receive an email.</p>
        ${o.transfer_reported ? "<p>Customer has reported a transfer.</p>" : ""}
        <form data-order-step="payment"><div class="form-grid">
        <label>Payment reference<input name="payment_reference" required maxlength="150"></label>
        <label>Amount received (₦)<input name="amount_received" type="number" min="0" step="0.01" required></label>
        </div><button class="btn green" type="submit">Confirm payment and notify customer</button></form>`}
      </section>
      <section class="detail-box order-step-panel"><h3>2. Order fulfilment</h3>
      ${dispatched ? `<p>${pickup ? "Ready for pickup" : "Dispatched"}. ${esc(o.carrier || "")} ${esc(o.tracking_reference || "")}</p>` :
        !paid || closed ? "<p>Available after payment is confirmed.</p>" :
        `<p>${pickup ? "Notify the customer when their order is ready for pickup." : "Enter courier details when the order is dispatched. The customer will receive an update."}</p>
        <form data-order-step="dispatch"><div class="form-grid">${pickup ? "" : `<label>Courier / carrier<input name="carrier" required maxlength="100" value="${esc(o.carrier || "")}"></label>
        <label>Courier tracking reference<input name="tracking_reference" required maxlength="150" value="${esc(o.tracking_reference || "")}"></label>`}</div>
        <button class="btn green" type="submit">${pickup ? "Mark ready for pickup" : "Mark dispatched and notify customer"}</button></form>`}
      </section>
      <section class="detail-box order-step-panel"><h3>3. Order completion</h3>
      ${o.status === "delivered" ? "<p>Order completed.</p>" : o.status === "dispatched" ?
        `<p>Mark complete once the customer has received the order.</p><form data-order-step="complete"><button class="btn green" type="submit">Mark received and complete</button></form>` :
        "<p>Available after fulfilment.</p>"}</section>
      ${!paid && !closed ? '<form data-order-step="cancel"><button class="btn outline" type="submit">Cancel unpaid order</button></form>' : ""}
      <h3>Receipt</h3><div class="receipt-order-actions"><label><input type="checkbox" data-send-receipt checked> Email receipt when generated</label>
      <button class="btn outline" type="button" data-generate-receipt="${esc(id)}"${paid && o.status !== "cancelled" ? "" : " disabled"}>Generate / View receipt</button></div>
      <h3>Order history</h3><div class="order-timeline">${events.map(e => `<div class="order-event"><b>${esc(e.status)}</b><p>${esc(e.note)}</p><small>${esc(date(e.created_at))}</small></div>`).join("")}</div>
      <p class="order-step-status" role="status"></p>`
    );
    document.querySelectorAll("[data-order-step]").forEach(form => form.addEventListener("submit", async event => {
      event.preventDefault();
      const step = form.dataset.orderStep;
      if (step === "cancel" && !confirm("Cancel this unpaid order?")) return;
      const fields = Object.fromEntries(new FormData(form));
      const payload = {
        status: step === "payment" ? "confirmed" : step === "dispatch" ? "dispatched" : step === "complete" ? "delivered" : "cancelled",
        payment_status: step === "payment" ? "paid" : o.payment_status,
        payment_reference: fields.payment_reference || o.payment_reference || "",
        delivery: o.delivery,
        carrier: fields.carrier || o.carrier || "",
        tracking_reference: fields.tracking_reference || o.tracking_reference || "",
        updated_at: o.updated_at,
        ...(step === "payment" ? { amount_received: Number(fields.amount_received) } : {})
      };
      const button = form.querySelector("button");
      button.disabled = true;
      const status = $(".order-step-status");
      try {
        const result = await api("/api/admin/orders/" + encodeURIComponent(id), { method: "PATCH", data: payload });
        await load();
        await editOrder(id);
        toast(step === "payment" ? (result.customerEmailSent ? "Payment confirmed and customer emailed." : "Payment confirmed. Customer email could not be sent.") :
          step === "dispatch" || step === "complete" ? (result.customerUpdateEmailSent ? "Order updated and customer emailed." : "Order updated. Customer email could not be sent.") : "Order cancelled.");
      } catch (error) {
        status.textContent = error.message;
        button.disabled = false;
      }
    }));
  } catch (error) { toast(error.message); }
}
document.addEventListener("submit", async (e) => {
  const form = e.target.closest("#delivery-settings-form");
  if (!form) return;
  e.preventDefault();
  const status = $("#delivery-settings-status"), button = form.querySelector('[type="submit"]');
  button.disabled = true;
  try {
    const days = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
    const deliveryAreas = form.elements.delivery_areas.value.split("\n").map((line) => line.trim()).filter(Boolean).map((line) => {
      const [name, fee, etaMinutes, ...extra] = line.split("|").map((part) => part.trim());
      if (!name || !fee || !etaMinutes || extra.length || !Number.isFinite(Number(fee)) || !Number.isInteger(Number(etaMinutes))) throw Error("Each delivery line must be Area | fee in naira | estimated minutes.");
      return { name, fee: Number(fee), etaMinutes: Number(etaMinutes) };
    });
    const openingHours = form.elements.opening_hours.value.split("\n").map((line) => line.trim()).filter(Boolean).map((line) => {
      const parts = line.split("|").map((part) => part.trim());
      const day = days.indexOf(parts[0]?.toLowerCase());
      if (day < 0) throw Error("Use a weekday name such as Monday.");
      if (parts.length === 2 && parts[1].toLowerCase() === "closed") return { day, closed: true };
      if (parts.length !== 3) throw Error("Each hours line must be Weekday | opening time | closing time, or Weekday | closed.");
      return { day, open: parts[1], close: parts[2], closed: false };
    });
    const pickupInstructions = form.elements.pickup_instructions.value.trim();
    const result = await api("/api/admin/site-settings", { method: "PATCH", data: { deliveryAreas, openingHours, pickupInstructions } });
    state.deliveryAreas = result.deliveryAreas;
    state.openingHours = result.openingHours;
    state.pickupInstructions = result.pickupInstructions;
    render();
    toast("Delivery areas and store hours saved.");
  } catch (error) {
    status.textContent = error.message;
    status.className = "form-error";
    button.disabled = false;
  }
});
document.addEventListener("click", async (e) => {
  const receiptButton = e.target.closest("[data-generate-receipt]");
  if (receiptButton) {
    receiptButton.disabled = true;
    try { await showReceipt(receiptButton.dataset.generateReceipt, !!$("[data-send-receipt]")?.checked); }
    catch (error) { toast(error.message); receiptButton.disabled = false; }
    return;
  }
  const emailReceipt = e.target.closest("[data-email-receipt]");
  if (emailReceipt) {
    emailReceipt.disabled = true;
    try { await showReceipt(emailReceipt.dataset.emailReceipt, true); }
    catch (error) { toast(error.message); emailReceipt.disabled = false; }
    return;
  }
  if (e.target.closest("[data-print-receipt]")) { window.print(); return; }
  const view = e.target.closest("[data-view]");
  if (view) {
    state.view = view.dataset.view;
    state.search = "";
    state.filter = "all";
    render();
    return;
  }
  const p = e.target.closest("[data-product]");
  if (p) editProduct(p.dataset.product);
  const m = e.target.closest("[data-media]");
  if (m) editMedia(m.dataset.media);
  const o = e.target.closest("[data-order]");
  if (o) editOrder(o.dataset.order);
  const recipe = e.target.closest("[data-recipe]");
  if (recipe) editRecipe(recipe.dataset.recipe);
  const staff = e.target.closest("[data-staff]");
  if (staff) {
    staff.disabled = true;
    try {
      await api("/api/admin/staff/" + encodeURIComponent(staff.dataset.staff), {
        method: "PATCH", data: { status: staff.dataset.status },
      });
      await load();
      toast(staff.dataset.status === "active" ? "Staff access restored." : "Staff access disabled.");
    } catch (error) { toast(error.message); staff.disabled = false; }
    return;
  }
  const action = e.target.closest("[data-action]");
  if (action?.dataset.action === "toggle-announcements") {
    action.disabled = true;
    try {
      const result = await api("/api/admin/site-settings", {
        method: "PATCH",
        data: { announcementsEnabled: !state.announcementsEnabled },
      });
      state.announcementsEnabled = result.announcementsEnabled;
      render();
      toast(state.announcementsEnabled ? "Announcement bar is on." : "Announcement bar is off.");
    } catch (error) {
      toast(error.message);
      action.disabled = false;
    }
    return;
  }
  if (action?.dataset.action === "new-product") editProduct();
  if (action?.dataset.action === "new-recipe") editRecipe();
  if (action?.dataset.action === "invite-staff") inviteStaff();
  if (action?.dataset.action === "delete-recipe") editRecipe(action.dataset.id);
  if (action?.dataset.action === "import-supplied") {
    action.disabled = true;
    try {
      const r = await api("/api/admin/import-supplied", {
        method: "POST",
        data: {},
      });
      await load();
      toast(
        r.inserted +
          " approved variants added as drafts. " +
          r.existing +
          " existing products preserved.",
      );
    } catch (e) {
      toast(e.message);
      action.disabled = false;
    }
  }

});
document.addEventListener("input", (e) => {
  if (e.target.id === "admin-search") {
    state.search = e.target.value;
    refreshList();
  }
});
document.addEventListener("change", (e) => {
  if (e.target.id === "admin-filter") {
    state.filter = e.target.value;
    refreshList();
  }
});
$(".dialog-close").addEventListener("click", closeDialog);
$("#admin-dialog").addEventListener("click", (e) => {
  if (e.target === $("#admin-dialog")) closeDialog();
});
$("#refresh-admin").addEventListener("click", async (e) => {
  e.currentTarget.disabled = true;
  try {
    await load();
    toast("Store data refreshed.");
  } catch (e) {
    $("#admin-content").innerHTML = errorHTML(e);
  } finally {
    $("#refresh-admin").disabled = false;
  }
});
load().catch((e) => {
  document.body.classList.remove("admin-loading");
  document.body.classList.add("admin-login-mode");
  $(".admin-nav").hidden = true;
  $("#admin-content").innerHTML = errorHTML(e);
});
let orderRefreshRunning = false;
setInterval(async () => {
  if (!state.authenticated || document.hidden || orderRefreshRunning || $("#admin-dialog[open]") || document.activeElement?.matches("input,textarea,select")) return;
  orderRefreshRunning = true;
  try {
    const { orders } = await api("/api/admin/orders");
    state.orders = orders;
    if (state.view === "orders") refreshList();
    else if (state.view === "overview") render();
  } catch {} finally {
    orderRefreshRunning = false;
  }
}, 30000);

$("#owner-logout").addEventListener("click", async event => {
  event.preventDefault();
  try {
    await api("/api/logout", { method: "POST" });
    location.replace("/");
  } catch (error) {
    toast(error.message);
  }
});
