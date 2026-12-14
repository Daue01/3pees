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
function display({ order: o, events }, owned = false) {
  const stages = ["new", "confirmed", "processing", "dispatched", "delivered"],
    index = stages.indexOf(o.status);
  $("#tracking-result").innerHTML =
    `<article class="tracking-result"><div class="eyebrow">${esc(o.id)}</div><h2>${o.status === "cancelled" ? "This order was cancelled." : o.status === "delivered" ? "Delivered. A little goodness has arrived." : "A little closer to your table."}</h2><span class="status-pill ${esc(o.status)}">${esc(o.status)}</span><div class="tracking-steps">${stages.map((s, i) => `<div class="tracking-step ${i < index ? "done" : i === index ? "current" : ""}">${i + 1}. ${s === "new" ? "Received" : s}</div>`).join("")}</div><div class="track-summary"><span>Products <b>${money(o.subtotal)}</b></span><span>Delivery <b>${money(o.delivery)}</b></span><span>Payment <b>${esc(o.payment_status)}</b></span></div>${o.carrier ? `<div class="detail-box"><h3>Delivery details</h3><p>Carrier: ${esc(o.carrier)}</p><p>Tracking reference: ${esc(o.tracking_reference)}</p></div>` : ""}<p class="track-note">Delivery charges and fulfilment arrangements are confirmed by the store. </p>${owned && o.payment_provider === "paystack" && o.payment_status === "unpaid" && o.status !== "cancelled" ? `<button class="btn green" type="button" data-pay-order="${esc(o.id)}">Continue to Paystack</button><p role="status"></p>` : ""}<h3 style="font-family:var(--heading-font, "Bricolage Grotesque", sans-serif);font-size:23px;margin-top:25px">Your order updates</h3><div class="order-timeline">${events.map((e) => `<div class="order-event"><b>${esc(e.status)}</b><p>${esc(e.note)}</p><small>${esc(date(e.created_at))}</small></div>`).join("")}</div><p class="track-note">Last updated ${esc(date(o.updated_at))} · Refresh this page or submit your tracking details again for the latest status.</p></article>`;
  $("#tracking-result").scrollIntoView({ behavior: "smooth", block: "start" });
}
$("#track-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const button = e.currentTarget.querySelector("button");
  button.disabled = true;
  $("#track-error").textContent = "";
  try {
    display(
      await api("/api/track", {
        id: $("#track-id").value.trim(),
        token: $("#track-key").value.trim(),
      }),
    );
  } catch (e) {
    $("#tracking-result").replaceChildren();
    $("#track-error").textContent = e.message;
  } finally {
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
    $("#track-key").value = fragment.get("key");
    $("#track-form").requestSubmit();
    history.replaceState(null, "", location.pathname);
  } else if (query.get("order")) {
    display(await api("/api/orders/mine/" + encodeURIComponent(query.get("order"))), true);
  }
}
showOrder().catch(e => { $("#track-error").textContent = e.message; }).finally(myOrders);
