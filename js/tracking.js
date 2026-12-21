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
    "₦" + Number(n || 0).toLocaleString("en-NG", { maximumFractionDigits: 2 }),
  date = (s) =>
    new Date(s).toLocaleString("en-NG", {
      timeZone: "Africa/Lagos",
      dateStyle: "medium",
      timeStyle: "short",
    });
async function api(path, data) {
  const r = await fetch(path, {
    method: data ? "POST" : "GET",
    credentials: "same-origin",
    headers: data
      ? { "Content-Type": "application/json", "X-3pees-Request": "1" }
      : {},
    body: data ? JSON.stringify(data) : undefined,
  });
  const b = await r.json();
  if (!r.ok) throw Error(b.error || "Please try again later.");
  return b;
}
let trackingCredential = null;
try { trackingCredential = JSON.parse(sessionStorage.getItem("3pees-payment-report") || "null"); } catch {}
function rememberTracking(credential) {
  trackingCredential = credential;
  try { sessionStorage.setItem("3pees-payment-report", JSON.stringify(credential)); } catch {}
}
function display({ order: o, events }, owned = false) {
  const stages = ["new", "confirmed", "processing", "dispatched", "delivered"];
  const stageLabel = (status) => status === "new" ? o.payment_status === "paid" ? "Paid" : "Awaiting payment"
    : status === "confirmed" ? "Paid"
      : status === "processing" ? "Preparing"
        : status === "dispatched" ? o.fulfillment_mode === "pickup" ? "Ready for pickup" : "Out for delivery"
          : status === "delivered" ? "Completed" : status;
  const statusLabel = o.status === "new" && o.payment_status === "paid" ? "Paid"
    : o.status === "cancelled" ? "Cancelled" : stageLabel(o.status);
  const index = stages.indexOf(o.status);
  $("#tracking-result").innerHTML =
    `<article class="tracking-result"><div class="tracking-id"><strong>${esc(o.id)}</strong><button type="button" class="copy-icon-button" data-copy-tracking="${esc(o.id)}" aria-label="Copy order tracking ID" title="Copy order tracking ID"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h3"/></svg></button><span role="status" class="copy-status"></span></div><h2>${o.status === "cancelled" ? "This order was cancelled." : o.status === "delivered" ? "Delivered. A little goodness has arrived." : "A little closer to your table."}</h2><span class="status-pill ${esc(o.status)}">${esc(statusLabel)}</span><div class="tracking-steps">${stages.map((s, i) => `<div class="tracking-step ${i < index ? "done" : i === index ? "current" : ""}">${i + 1}. ${esc(stageLabel(s))}</div>`).join("")}</div><div class="track-summary"><span>Products <b>${money(o.subtotal)}</b></span><span>Delivery <b>${o.fulfillment_mode === "pickup" ? "Pickup" : o.delivery ? money(o.delivery) : "Arranged separately"}</b></span><span>Payment <b>${esc(o.payment_status === "paid" ? "Paid" : "Awaiting payment")}</b></span></div>${o.area ? `<div class="detail-box"><h3>${o.fulfillment_mode === "pickup" ? "Pickup" : "Delivery"} details</h3><p>${esc(o.area)}</p>${o.carrier ? `<p>Carrier: ${esc(o.carrier)}</p><p>Tracking reference: ${esc(o.tracking_reference)}</p>` : ""}</div>` : ""}<p class="track-note">Your order number is ${esc(o.id)}. Keep this page to return for updates.</p>${owned && o.payment_provider === "paystack" && o.payment_status === "unpaid" && o.status !== "cancelled" ? `<button class="btn green" type="button" data-pay-order="${esc(o.id)}">Continue to Paystack</button><p role="status"></p>` : ""}<h3 class="tracking-updates-heading">Your order updates</h3><div class="order-timeline">${events.map((e) => `<div class="order-event"><b>${esc(e.status)}</b><p>${esc(e.note)}</p><small>${esc(date(e.created_at))}</small></div>`).join("")}</div><p class="track-note">Last updated ${esc(date(o.updated_at))} · Refresh this page or submit your tracking details again for the latest status.</p></article>`;
  const reportCredential = trackingCredential;
  if (o.payment_provider === "bank_transfer" && o.payment_status === "unpaid" && o.status !== "cancelled" && reportCredential?.id === o.id && reportCredential?.token && Date.now() < reportCredential.expires && !events.some((event) => event.status === "payment_reported")) {
    const report = document.createElement("section");
    report.className = "tracking-transfer-report";
    const action = document.createElement("button");
    action.type = "button";
    action.className = "btn";
    action.dataset.paymentReport = "";
    action.textContent = "I've paid";
    const status = document.createElement("p");
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    status.textContent = "After you report payment, we’ll check the bank credit and email you when it’s confirmed.";
    report.append(action, status);
    $("#tracking-result article").append(report);
  }
  $("#tracking-result").scrollIntoView({ behavior: "smooth", block: "start" });
}
$("#track-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const button = e.currentTarget.querySelector("button");
  button.disabled = true;
  $("#track-error").textContent = "";
  try {
    const id = $("#track-id").value.trim();
    if (!trackingCredential?.token || trackingCredential.id !== id)
      throw Error("Open the tracking link in your order email to view this order.");
    const credential = { id, token: trackingCredential.token };
    const result = await api("/api/track", credential);
    rememberTracking({ ...credential, expires: Date.parse(result.order.created_at) + 30 * 60 * 1000 });
    display(result);
  } catch (e) {
    $("#tracking-result").replaceChildren();
    $("#track-error").textContent = e.message;
  } finally {
    button.disabled = false;
  }
});
document.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-payment-report]");
  if (!button) return;
  const credential = trackingCredential;
  const status = button.parentElement.querySelector("[role=status]");
  button.disabled = true;
  status.textContent = "Sending your report…";
  try {
    const response = await fetch("/api/payment-reports", {
      method: "POST", credentials: "same-origin",
      headers: { "Content-Type": "application/json", "X-3pees-Request": "1" },
      body: JSON.stringify(credential),
    });
    const result = await response.json();
    if (!response.ok) throw Error(result.error || "Please try again.");
    const refreshed = await api("/api/track", credential);
    const report = button.parentElement;
    report.innerHTML = `<p>Payment reported. Copy your tracking ID for your records.</p>
      <div class="tracking-id"><strong>${esc(credential.id)}</strong>
      <button type="button" class="copy-icon-button" data-copy-tracking="${esc(credential.id)}" aria-label="Copy tracking ID">Copy</button>
      <span role="status" class="copy-status"></span></div>`;
    const begin = document.createElement("button");
    begin.type = "button";
    begin.className = "btn";
    begin.textContent = "Begin order tracking";
    begin.addEventListener("click", () => display(refreshed), { once: true });
    report.append(begin);
  } catch (error) {
    status.textContent = error.message;
    button.disabled = false;
  }
});
async function myOrders() {
  try {
    const { orders } = await api("/api/orders/mine");
    if (!orders.length) return;
    $("#my-orders").innerHTML =
      "<h2>Your recent orders.</h2>" +
      orders
        .map(
          (o) =>
            `<div class="my-order-row"><div><b>${esc(o.id)}</b><small>${esc(date(o.created_at))}</small></div><span class="status-pill ${esc(o.status)}">${esc(o.status)}</span><button class="table-action" data-my-order="${esc(o.id)}">View status</button></div>`,
        )
        .join("");
  } catch {}
}
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-my-order]");
  if (!b) return;
  b.disabled = true;
  try {
    display(
      await api("/api/orders/mine/" + encodeURIComponent(b.dataset.myOrder)), true,
    );
  } catch (e) {
    $("#track-error").textContent = e.message;
  } finally {
    b.disabled = false;
  }
});
async function showOrder() {
  const fragment = new URLSearchParams(location.hash.slice(1));
  const query = new URLSearchParams(location.search);
  const reference = query.get("reference") || query.get("trxref");
  if (reference) {
    $("#track-error").textContent = "Checking payment with Paystack…";
    const payment = await api("/api/payments/paystack/verify?reference=" + encodeURIComponent(reference));
    $("#track-error").textContent = payment.paid ? "" :
      "Payment has not been confirmed. If you were debited, check back before paying again.";
    if (payment.paid) history.replaceState(null, "", "?order=" + encodeURIComponent(payment.order_id));
    display(await api("/api/orders/mine/" + encodeURIComponent(payment.order_id)), true);
  } else if (fragment.get("id") && fragment.get("key")) {
    $("#track-id").value = fragment.get("id");
    rememberTracking({ id: fragment.get("id"), token: fragment.get("key"), expires: Date.now() + 30 * 60 * 1000 });
    $("#track-form").requestSubmit();
    // Keep the tracking link in the address bar so refresh and bookmarks work.
  } else if (query.get("order")) {
    display(await api("/api/orders/mine/" + encodeURIComponent(query.get("order"))), true);
  }
}
showOrder().catch(e => { $("#track-error").textContent = e.message; }).finally(myOrders);

document.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-copy-tracking]");
  if (!button) return;
  const status = button.parentElement.querySelector("[role=status]");
  try {
    await navigator.clipboard.writeText(button.dataset.copyTracking);
    status.textContent = "Copied.";
  } catch {
    status.textContent = "Select the order number to copy it.";
  }
});
