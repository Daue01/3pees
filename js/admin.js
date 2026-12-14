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
    profileImages: [],
    search: "",
    filter: "all",
  },
  toastTimer;
async function api(path, { method = "GET", data, raw, headers = {} } = {}) {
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
    throw Error("The server returned an unexpected response. Please refresh.");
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
  return `<div class="admin-error" role="alert">${esc(e.message)}</div>`;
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
  const b = await api("/api/session");
  if (!b.admin) {
    $("#admin-content").innerHTML = `<form id="owner-login" class="form-card">
      <h2>Sign in to manage your store</h2>
      <div class="form-grid"><label>Email<input name="email" type="email" autocomplete="username" required></label>
      <label>Password<input name="password" type="password" autocomplete="current-password" required></label></div>
      <button class="btn green" type="submit">Sign in</button>
      <p role="alert"></p></form>`;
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
  const [p, m, o, profiles] = await Promise.all([
    api("/api/admin/products"),
    api("/api/admin/media"),
    api("/api/admin/orders"),
    api("/api/admin/range-images"),
  ]);
  state.products = p.products;
  state.media = m.media;
  state.orders = o.orders;
  state.profileImages = profiles.images;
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
function orderRows(orders) {
  return orders
    .map(
      (o) =>
        `<tr><td><b>${esc(o.id)}</b><br><small>${esc(date(o.created_at))}</small></td><td>${esc(o.customer_name)}<br><small>${esc(o.area)}</small></td><td>${money(o.subtotal + o.delivery)}</td><td>${pill(o.payment_status)}</td><td>${pill(o.status)}</td><td><button class="table-action" data-order="${esc(o.id)}">View order</button></td></tr>`,
    )
    .join("");
}
function ordersTable(orders) {
  return orders.length
    ? `<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Payment</th><th>Fulfilment</th><th>Manage</th></tr></thead><tbody>${orderRows(orders)}</tbody></table></div>`
    : '<div class="admin-empty"><h3>No orders here yet.</h3><p>Submitted customer orders will appear here. You can also create an order through checkout.</p><a class="btn outline" href="/shop.html" target="_blank" rel="noopener">Open the shop</a></div>';
}
function overview() {
  title(
    "Welcome to your workspace.",
    "A clear view of your products, images and customer orders.",
  );
  const published = state.products.filter(
      (p) => p.status === "published",
    ).length,
    active = state.orders.filter(
      (o) => !["delivered", "cancelled"].includes(o.status),
    ).length,
    paid = state.orders
      .filter((o) => o.payment_status === "paid" && o.status !== "cancelled")
      .reduce((a, o) => a + o.subtotal + o.delivery, 0);
  return (
    setup() +
    `<div class="stats-grid"><div class="stat-card"><span>Published products</span><b>${published}</b><small>${state.products.filter((p) => p.status === "draft").length} products in draft</small></div><div class="stat-card"><span>Active orders</span><b>${active}</b><small>${state.orders.filter((o) => o.status === "new").length} awaiting review</small></div><div class="stat-card"><span>Images in your library</span><b>${state.media.length}</b><small>${state.media.filter((m) => m.status === "draft").length} unpublished</small></div><div class="stat-card"><span>Recorded paid value</span><b style="font-size:29px">${money(paid)}</b><small>Latest ${state.orders.length} orders · manually recorded</small></div></div><section class="admin-panel"><div class="admin-panel-head"><div><h2>Your latest orders</h2><p>Keep every customer’s order moving.</p></div><button class="btn outline" data-view="orders">All orders</button></div>${ordersTable(state.orders.slice(0, 7))}</section><div class="admin-panel"><h2>A simple publishing workflow.</h2><p>Upload an image → publish the image → create or edit a product → check details and stock → publish the product.</p><p>Orders reserve stock when submitted. Cancelling an unpaid order before dispatch restores its reserved stock. Tracking updates are visible to anyone holding the private tracking link.</p></div>`
  );
}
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
function profilePhotoPanel() {
  return `<section class="admin-panel"><div class="admin-panel-head"><div><div class="eyebrow">The supplied sample range</div><h2>Put your own products in the picture.</h2><p>Upload a photo directly to each product profile. This publishes the photo on the homepage explorer and learning page, while the catalogue product stays in draft.</p></div><a class="text-link" href="/our-products.html" target="_blank" rel="noopener">View product profiles</a></div><div class="profile-photo-grid">${(
    globalThis.PRODUCT_RANGE || []
  )
    .map((p) => {
      const current = state.profileImages.find((i) => i.profile_id === p.id);
      return `<article class="profile-photo-card"><img src="${current ? esc(current.url) : "images/product-placeholder.svg"}" alt="${esc(p.name)} profile photo"><div><h3>${esc(p.name)}</h3><label class="profile-file-label">Upload & publish this product’s photo<input type="file" data-profile-upload="${p.id}" accept="image/jpeg,image/png,image/webp" aria-label="Upload and publish ${esc(p.name)} photo"></label><label>Or use a published library image<select data-profile-select="${p.id}"><option value="">Choose a photo</option>${state.media
        .filter((m) => m.status === "published")
        .map(
          (m) =>
            `<option value="${m.id}" ${current?.media_id === m.id ? "selected" : ""}>${esc(m.alt || m.filename)}</option>`,
        )
        .join(
          "",
        )}</select></label><div class="profile-photo-actions"><button class="table-action" data-profile-save="${p.id}">Use selected photo</button>${current ? `<button class="danger-button" data-profile-remove="${p.id}">Remove from profile</button>` : ""}</div><p class="profile-upload-status" id="profile-status-${p.id}" role="status"></p></div></article>`;
    })
    .join(
      "",
    )}</div><p class="form-note">JPG, PNG or WebP, up to 4 MB. Profile photos are public content. Prices, stock and product publishing are managed separately.</p></section>`;
}
function mediaView() {
  title(
    "Your image library.",
    "Upload food and product photography, then choose what is ready to publish.",
  );
  return (
    profilePhotoPanel() +
    `<section class="admin-panel"><div class="upload-drop" id="upload-drop"><h3>Make room for something beautiful.</h3><p>Choose or drop images here. JPG, PNG or WebP · up to 4 MB each.<br>New uploads are saved as drafts and stay private.</p><input type="file" id="upload-images" accept="image/jpeg,image/png,image/webp" multiple aria-label="Upload images"><div id="upload-progress" class="upload-progress" role="status"></div></div><div class="admin-toolbar"><input class="toolbar-search" id="admin-search" type="search" placeholder="Search image names…" aria-label="Search images" value="${esc(state.search)}"><select id="admin-filter" aria-label="Filter images"><option value="all">All images</option><option value="draft" ${state.filter === "draft" ? "selected" : ""}>Draft images</option><option value="published" ${state.filter === "published" ? "selected" : ""}>Published images</option></select></div><div id="media-list">${mediaList()}</div></section>`
  );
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
  }[state.view]();
  if (state.view === "media") setupUpload();
  labelTables();
}
function refreshList() {
  const target = {
    products: ["#product-list", productList],
    media: ["#media-list", mediaList],
    orders: ["#orders-list", ordersList],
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
function editProduct(id) {
  const p = state.products.find((x) => x.id === id) || {
    name: "",
    category: 0,
    size: "",
    price: 0,
    stock: 5,
    status: "draft",
    image: "",
    description: "",
    ingredients: "",
    storage: "",
  };
  const hasCurrentPhoto = builtinImages.some(({ value }) => value === p.image);
  const photoOptions = !hasCurrentPhoto && /^(images|assets)\//.test(p.image)
    ? [{ label: "Current product photo", value: p.image }, ...builtinImages]
    : builtinImages;
  dialog(
    `<div class="eyebrow">Product editor</div><h2>${p.id ? "A little polish." : "Add something good."}</h2><p class="dialog-intro">Confirm product details and allergens before publishing. Prices are in Nigerian naira.</p><form id="product-form"><div class="editor-image"><img id="product-image-preview" src="${esc(p.image || "images/white-flour.png")}" alt="Product image preview"><label>Product photograph<select name="image" id="product-image-select"><option value="">No image selected</option><optgroup label="3Pees Packaging & Products">${photoOptions.map((b) => `<option value="${esc(b.value)}" ${p.image === b.value ? "selected" : ""}>${esc(b.label)}</option>`).join("")}</optgroup><optgroup label="Your uploaded images">${state.media.map((m) => `<option value="${m.url}" ${p.image === m.url ? "selected" : ""}>${esc(m.filename)} · ${m.status}</option>`).join("")}</optgroup></select></label><div style="margin-top:8px;display:flex;align-items:center;gap:10px;"><label class="btn outline" style="padding:6px 14px;font-size:0.875rem;cursor:pointer;"><span>📷 Upload photo from device</span><input type="file" id="product-file-upload" accept="image/jpeg,image/png,image/webp" style="display:none"></label><span id="product-file-upload-status" style="font-size:0.85rem;color:var(--muted)"></span></div></div><div class="form-grid"><label class="full">Product name<input name="name" value="${esc(p.name)}" required maxlength="120"></label><label>Category<select name="category">${cats.map((c, i) => `<option value="${i}" ${p.category === i ? "selected" : ""}>${c}</option>`).join("")}</select></label><label>Pack size<input name="size" value="${esc(p.size)}" required maxlength="80" placeholder="e.g. 500 g"></label><label>Price (₦)<input name="price" type="number" value="${p.price}" step="0.01" min="0" max="1000000" required></label><label>Available stock<input name="stock" type="number" value="${p.stock}" step="1" min="0" max="1000000" required></label><label class="full">Description<textarea name="description" maxlength="3000">${esc(p.description)}</textarea></label><label class="full">Ingredients & allergens<textarea name="ingredients" maxlength="2000">${esc(p.ingredients)}</textarea></label><label class="full">Storage instructions<textarea name="storage" maxlength="1000">${esc(p.storage)}</textarea></label><label class="full">Publishing state<select name="status">${["draft", "published", "archived"].map((x) => `<option ${p.status === x ? "selected" : ""}>${x}</option>`).join("")}</select></label></div><div class="dialog-actions">${p.id ? `<button type="button" class="danger-button" id="delete-product">Delete product</button>` : '<span class="form-note">Draft products cannot be purchased.</span>'}<button class="btn green" type="submit">Save product</button></div></form>`,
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
  $("#product-form").addEventListener("submit", (e) => {
    e.preventDefault();
    saveForm(e.currentTarget, async () => {
      const fd = Object.fromEntries(new FormData(e.currentTarget));
      await api("/api/admin/products", {
        method: "POST",
        data: {
          ...fd,
          category: Number(fd.category),
          price: Number(fd.price),
          stock: Number(fd.stock),
          ...(p.id
            ? { id: p.id, updated_at: p.updated_at, original_stock: p.stock }
            : {}),
        },
      });
      toast("Product saved. Storefront updates on refresh.");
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
async function showReceipt(id) {
  const { receipt: r } = await api("/api/admin/orders/" + encodeURIComponent(id) + "/receipt", {
    method: "POST", data: {},
  });
  dialog(`<article id="receipt-preview" class="receipt"><header class="receipt-header"><div><span class="eyebrow">Three Pees Foods</span><h2>Payment receipt</h2></div><strong class="receipt-paid">PAID</strong></header>
    <dl class="receipt-meta"><div><dt>Receipt number</dt><dd>${esc(r.number)}</dd></div><div><dt>Issued</dt><dd>${esc(date(r.issued_at))}</dd></div><div><dt>Order reference</dt><dd>${esc(r.order_id)}</dd></div><div><dt>Customer</dt><dd>${esc(r.customer_name)}<br>${esc(r.email)}</dd></div></dl>
    <table class="receipt-items"><thead><tr><th>Item</th><th>Qty</th><th>Unit price</th><th>Amount</th></tr></thead><tbody>${r.items.map(i => `<tr><td>${esc(i.name)}<br><small>${esc(i.size)}</small></td><td>${i.quantity}</td><td>${money(i.price)}</td><td>${money(i.price * i.quantity)}</td></tr>`).join("")}</tbody></table>
    <dl class="receipt-totals"><div><dt>Products</dt><dd>${money(r.subtotal)}</dd></div><div><dt>Delivery</dt><dd>${money(r.delivery)}</dd></div><div class="receipt-total"><dt>Total paid</dt><dd>${money(r.total)}</dd></div></dl>
    <p><strong>Payment method:</strong> ${esc(r.payment_method)}<br><strong>Payment reference:</strong> ${esc(r.payment_reference)}</p><p>Thank you for choosing Three Pees Foods.</p>
    <div class="receipt-actions"><button class="btn green" type="button" data-print-receipt>Print / Save as PDF</button><button class="btn outline" type="button" data-order="${esc(id)}">Back to order</button></div></article>`);
  document.body.classList.add("receipt-open");
}
async function editOrder(id) {
  try {
    const {
      order: o,
      items,
      events,
    } = await api("/api/admin/orders/" + encodeURIComponent(id));
    const statuses = [
      "new",
      "confirmed",
      "processing",
      "dispatched",
      "delivered",
    ];
    const ix = statuses.indexOf(o.status),
      allowed = [
        o.status,
        ...(ix >= 0 && ix < 4 ? [statuses[ix + 1]] : []),
        ...(ix >= 0 && ix <= 2 && o.payment_status === "unpaid"
          ? ["cancelled"]
          : []),
      ];
    dialog(
      `<div class="eyebrow">Order details</div><h2>${esc(o.id)}</h2><p class="dialog-intro">Received ${esc(date(o.created_at))} · ${pill(o.status)} ${pill(o.payment_status)}</p><div class="order-detail-grid"><div class="detail-box"><h3>Customer</h3><p>${esc(o.customer_name)}</p><p class="contact-value">${esc(o.email)}</p><p>${esc(o.phone)}</p></div><div class="detail-box"><h3>Delivery</h3><p>${esc(o.address)}</p><p>${esc(o.area)}</p>${o.notes ? `<p>${esc(o.notes)}</p>` : ""}</div></div><div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Product</th><th>Quantity</th><th>Line total</th></tr></thead><tbody>${items.map((i) => `<tr><td>${esc(i.name)}<br><small>${esc(i.size)}</small></td><td>${i.quantity}</td><td>${money(i.price * i.quantity)}</td></tr>`).join("")}</tbody></table></div><div class="order-totals"><span>Products: <b>${money(o.subtotal)}</b></span><span>Delivery: <b>${money(o.delivery)}</b></span><span>Total: <b>${money(o.subtotal + o.delivery)}</b></span></div><form id="order-form"><h3 style="font-family:var(--heading-font, "Bricolage Grotesque", sans-serif);font-size:25px;margin-bottom:20px">Keep your customer in the loop.</h3><div class="form-grid"><label>Fulfilment status<select name="status">${[...new Set(allowed)].map((x) => `<option ${o.status === x ? "selected" : ""}>${x}</option>`).join("")}</select></label><label>Payment record<select name="payment_status"><option value="unpaid" ${o.payment_status === "unpaid" ? "selected" : ""}>Unpaid</option><option value="paid" ${o.payment_status === "paid" ? "selected" : ""}>Paid — manually confirmed</option></select></label><label class="full">Payment reference (required when paid)<input name="payment_reference" maxlength="150" value="${esc(o.payment_reference)}" placeholder="Bank transfer or other verified reference"></label><label>Delivery charge (₦)<input name="delivery" type="number" min="0" max="1000000" step="0.01" value="${o.delivery}"></label><label>Courier / carrier<input name="carrier" maxlength="100" value="${esc(o.carrier)}"></label><label class="full">Courier tracking reference<input name="tracking_reference" maxlength="150" value="${esc(o.tracking_reference)}" placeholder="Required with the carrier before dispatch"></label><label class="full">Customer-visible update<textarea name="note" maxlength="500" placeholder="e.g. Your order has been packed and is ready for dispatch."></textarea></label></div><p class="form-note">Payment is recorded manually; this does not charge a card. Tracking follows these updates and is not live GPS. Paid orders cannot be cancelled here; refunds require a separate process.</p><div class="dialog-actions"><span class="form-note">Move through fulfilment one step at a time.</span><button class="btn green" type="submit">Save order update</button></div></form><h3 style="font-family:var(--heading-font, "Bricolage Grotesque", sans-serif);font-size:24px;margin-top:30px">Order history</h3><div class="order-timeline">${events.map((e) => `<div class="order-event"><b>${esc(e.status)}</b><p>${esc(e.note)}</p><small>${esc(date(e.created_at))}</small></div>`).join("")}</div>`,
    );
    if (o.payment_provider === "paystack") {
      const form = $("#order-form");
      form.elements.payment_status.disabled = true;
      form.elements.payment_status.options[1].textContent = "Paid via Paystack";
      form.elements.payment_reference.readOnly = true;
      form.elements.delivery.readOnly = true;
      form.querySelector(".form-note").textContent =
        "Paystack confirms payment for products automatically. Arrange delivery charges separately.";
    }
    const receiptActions = document.createElement("div");
    receiptActions.className = "receipt-order-actions";
    const canReceipt = o.payment_status === "paid" && !["new", "cancelled"].includes(o.status);
    receiptActions.innerHTML = `<button class="btn outline" type="button" data-generate-receipt="${esc(id)}"${canReceipt ? "" : " disabled"}>Generate / View receipt</button><p class="form-note">Save the confirmed order and full payment first. Set delivery charges before marking paid, and verify the total received in your bank account. Receipts are generated only when you click this button.</p>`;
    if (o.payment_provider === "paystack") receiptActions.querySelector("p").textContent = "Confirm the order and wait for Paystack to verify payment before issuing a receipt.";
    $("#order-form").before(receiptActions);
    $("#order-form").addEventListener("submit", (e) => {
      e.preventDefault();
      saveForm(e.currentTarget, async () => {
        const fd = Object.fromEntries(new FormData(e.currentTarget));
        await api("/api/admin/orders/" + encodeURIComponent(id), {
          method: "PATCH",
          data: {
            ...fd,
            payment_status: fd.payment_status || o.payment_status,
            delivery: Number(fd.delivery),
            updated_at: o.updated_at,
          },
        });
        toast("Order updated. Tracking now shows the latest status.");
      });
    });
  } catch (e) {
    toast(e.message);
  }
}
document.addEventListener("click", async (e) => {
  const receiptButton = e.target.closest("[data-generate-receipt]");
  if (receiptButton) {
    receiptButton.disabled = true;
    try { await showReceipt(receiptButton.dataset.generateReceipt); }
    catch (error) { toast(error.message); receiptButton.disabled = false; }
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
  const action = e.target.closest("[data-action]");
  if (action?.dataset.action === "new-product") editProduct();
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
load().catch((e) => ($("#admin-content").innerHTML = errorHTML(e)));

async function uploadProfilePhoto(profile, file, input) {
  const label =
    (globalThis.PRODUCT_RANGE || []).find((p) => p.id === profile)?.name ||
    "this product";
  if (
    !confirm(
      "Publish this photo on the " +
        label +
        " learning page and homepage explorer? The product will remain in its current catalogue state.",
    )
  ) {
    input.value = "";
    return;
  }
  const status = document.querySelector("#profile-status-" + profile);
  input.disabled = true;
  status.textContent = "Uploading your original photo…";
  try {
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size > 4 * 1024 * 1024
    )
      throw Error("Choose a JPG, PNG or WebP file up to 4 MB.");
    const bitmap = await createImageBitmap(file);
    if (bitmap.width * bitmap.height > 40000000) {
      bitmap.close();
      throw Error("Please resize this image before uploading.");
    }
    bitmap.close();
    const m = await api("/api/admin/media", {
      method: "POST",
      raw: file,
      headers: {
        "Content-Type": file.type,
        "X-Filename": encodeURIComponent(file.name),
        "X-Alt": encodeURIComponent(label + " — 3Pees product packaging"),
      },
    });
    await api("/api/admin/media/" + m.id, {
      method: "PATCH",
      data: { status: "published", alt: label + " — 3Pees product packaging" },
    });
    await api("/api/admin/range-images", {
      method: "POST",
      data: { profile_id: profile, media_id: m.id },
    });
    await load();
    toast(label + " photo published. Refresh the storefront to see it.");
  } catch (e) {
    status.textContent = e.message;
    input.disabled = false;
  }
}
document.addEventListener("change", (e) => {
  if (e.target.matches("[data-profile-upload]") && e.target.files[0])
    uploadProfilePhoto(
      e.target.dataset.profileUpload,
      e.target.files[0],
      e.target,
    );
});
document.addEventListener("click", async (e) => {
  const save = e.target.closest("[data-profile-save]"),
    remove = e.target.closest("[data-profile-remove]");
  if (!save && !remove) return;
  const profile = save?.dataset.profileSave || remove.dataset.profileRemove;
  const status = document.querySelector("#profile-status-" + profile);
  const button = save || remove;
  button.disabled = true;
  try {
    if (save) {
      const id = document.querySelector(
        '[data-profile-select="' + profile + '"]',
      ).value;
      if (!id) throw Error("Choose a published library photo first.");
      await api("/api/admin/range-images", {
        method: "POST",
        data: { profile_id: profile, media_id: id },
      });
    } else {
      await api("/api/admin/range-images/" + profile, { method: "DELETE" });
    }
    await load();
    toast(
      save
        ? "Profile photo updated."
        : "Photo removed from the profile. The library copy is preserved.",
    );
  } catch (e) {
    status.textContent = e.message;
    button.disabled = false;
  }
});

$("#owner-logout").addEventListener("click", async event => {
  event.preventDefault();
  try {
    await api("/api/logout", { method: "POST" });
    location.replace("/");
  } catch (error) {
    toast(error.message);
  }
});
