import Razorpay from "razorpay";
import utils from "razorpay/dist/utils/razorpay-utils.js";

export function fail(status, message) {
  throw Object.assign(new Error(message), { status });
}

async function providerCall(action) {
  try {
    return await action();
  } catch {
    fail(
      502,
      "Unable to reach the payment provider. Retry with the same order.",
    );
  }
}

const amount = (order) => Math.round(order.totalPrice * 100);

export function webhookCapture(raw, signature) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) fail(503, "Payment webhook is not configured.");
  if (
    !Buffer.isBuffer(raw) ||
    typeof signature !== "string" ||
    !/^[a-f0-9]{64}$/.test(signature) ||
    !utils.validateWebhookSignature(raw, signature, secret)
  ) {
    fail(400, "Invalid webhook signature.");
  }
  const event = JSON.parse(raw.toString("utf8"));
  if (event?.event !== "payment.captured") return null;
  const payment = event.payload?.payment?.entity;
  if (
    typeof payment?.id !== "string" ||
    !/^pay_[A-Za-z0-9]{1,64}$/.test(payment.id) ||
    typeof payment.order_id !== "string" ||
    !/^order_[A-Za-z0-9]{1,64}$/.test(payment.order_id)
  ) {
    fail(400, "Incomplete payment event.");
  }
  return payment;
}

export function checkCapture(order, payment, paymentId) {
  if (
    !payment ||
    payment.id !== paymentId ||
    payment.order_id !== order.providerOrderId ||
    payment.currency !== "INR" ||
    payment.amount !== amount(order) ||
    payment.status !== "captured" ||
    payment.captured !== true ||
    (payment.amount_refunded ?? 0) !== 0
  ) {
    fail(
      409,
      "Payment has not been confirmed. Check your order before paying again.",
    );
  }
  return payment.id;
}

export function gateway(client, credentials = process.env) {
  const { RAZORPAY_KEY_ID: key, RAZORPAY_KEY_SECRET: secret } = credentials;
  if (!key || !secret)
    fail(503, "Online payment is unavailable. Choose cash instead.");
  const api = client ?? new Razorpay({ key_id: key, key_secret: secret });
  return {
    checkout(order) {
      return {
        key,
        orderId: order.providerOrderId,
        amount: amount(order),
        currency: "INR",
      };
    },
    async create(order) {
      const result = await providerCall(() =>
        api.orders.create({
          amount: amount(order),
          currency: "INR",
          receipt: String(order._id),
        }),
      );
      if (
        !result?.id ||
        result.amount !== amount(order) ||
        result.currency !== "INR"
      ) {
        fail(502, "Invalid payment provider response.");
      }
      return result.id;
    },
    async verify(order, body) {
      const {
        razorpay_order_id: orderId,
        razorpay_payment_id: paymentId,
        razorpay_signature: signature,
      } = body;
      if (
        !order.providerOrderId ||
        orderId !== order.providerOrderId ||
        typeof paymentId !== "string" ||
        !/^pay_[A-Za-z0-9]{1,64}$/.test(paymentId) ||
        typeof signature !== "string" ||
        !/^[a-f0-9]{64}$/.test(signature) ||
        !utils.validatePaymentVerification(
          {
            order_id: order.providerOrderId,
            payment_id: paymentId,
          },
          signature,
          secret,
        )
      ) {
        fail(400, "Payment verification failed.");
      }
      if (order.paymentDone && order.providerPaymentId === paymentId)
        return paymentId;
      const payment = await providerCall(() => api.payments.fetch(paymentId));
      return checkCapture(order, payment, paymentId);
    },
    // Recover a lost browser callback using authenticated server-to-server data.
    async reconcile(order) {
      const response = await providerCall(() =>
        api.orders.fetchPayments(order.providerOrderId),
      );
      if (!Array.isArray(response?.items))
        fail(502, "Cannot confirm payment status.");
      const captured = response.items.find((p) => p.status === "captured");
      if (captured?.id) return checkCapture(order, captured, captured.id);
      if (response.items.some((p) => p.status !== "failed")) {
        fail(409, "Payment is pending review. Do not pay again.");
      }
      return null;
    },
  };
}
