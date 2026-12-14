"use strict";

// Both the checkout confirmation and order tracking can resume the same payment.
document.addEventListener("click", async event => {
  const button = event.target.closest("[data-pay-order]");
  if (!button || button.disabled) return;
  const status = button.nextElementSibling;
  button.disabled = true;
  status.textContent = "Opening Paystack…";
  try {
    const response = await fetch("/api/payments/paystack/initialize", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-3pees-Request": "1" },
      body: JSON.stringify({ id: button.dataset.payOrder }),
    });
    const payment = await response.json();
    if (!response.ok) throw Error(payment.error || "Unable to open Paystack. Please retry.");
    const link = new URL(payment.authorization_url);
    if (link.origin !== "https://checkout.paystack.com") throw Error("Invalid checkout address.");
    location.assign(link.href);
  } catch (error) {
    status.textContent = error.message;
  } finally {
    button.disabled = false;
  }
});
