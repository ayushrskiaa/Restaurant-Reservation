import { api } from "../../lib/api";

// UUIDs are guest access credentials. Keep them out of URLs and logs.
const historyKey = "orderlytics.order-access.v1";
export function accessKeys() {
  const keys = JSON.parse(localStorage.getItem(historyKey) || "[]");
  return keys.filter((id) => typeof id === "string").slice(0, 20);
}

// The same form after a timeout must reuse its original server order.
// Fingerprint instead of storing names, phone numbers or addresses.
export async function startAttempt(payload) {
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  const key =
    "orderlytics.pending." + Array.from(new Uint8Array(digest)).join("-");
  const requestId = localStorage.getItem(key) || crypto.randomUUID();
  localStorage.setItem(key, requestId);
  const keys = [...new Set([requestId, ...accessKeys()])].slice(0, 20);
  localStorage.setItem(historyKey, JSON.stringify(keys));
  return { requestId, complete: () => localStorage.removeItem(key) };
}

let checkoutScript;
function loadCheckout() {
  if (window.Razorpay) return Promise.resolve();
  if (!checkoutScript)
    checkoutScript = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      const fail = () => {
        script.remove();
        checkoutScript = null;
        reject(
          new Error(
            "Could not load Razorpay. Check your connection and try again.",
          ),
        );
      };
      const timer = setTimeout(fail, 15000);
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = () => {
        clearTimeout(timer);
        if (window.Razorpay) resolve();
        else fail();
      };
      script.onerror = () => {
        clearTimeout(timer);
        fail();
      };
      document.head.appendChild(script);
    });
  return checkoutScript;
}

export async function pay(payment, body, dialog) {
  await loadCheckout();
  if (!dialog?.isConnected) throw new Error("Checkout closed.");
  // A native modal dialog makes external payment frames inert.
  dialog.close();
  try {
    const response = await new Promise((resolve, reject) => {
      const checkout = new window.Razorpay({
        key: payment.key,
        order_id: payment.orderId,
        currency: payment.currency,
        amount: payment.amount,
        name: "Orderlytics",
        prefill: { name: body.customerName, contact: body.phoneNumber },
        handler: resolve,
        modal: {
          ondismiss: () =>
            reject(new Error("Payment cancelled. Your cart is saved.")),
        },
      });
      checkout.open();
    });
    try {
      return await api("/orders/verify", {
        method: "POST",
        body: {
          requestId: body.requestId,
          razorpay_order_id: response.razorpay_order_id,
          razorpay_payment_id: response.razorpay_payment_id,
          razorpay_signature: response.razorpay_signature,
        },
      });
    } catch {
      throw new Error(
        "We could not confirm payment. Check My orders before paying again. If charged, contact the restaurant with your Razorpay receipt.",
      );
    }
  } finally {
    if (dialog.isConnected) dialog.showModal();
  }
}
