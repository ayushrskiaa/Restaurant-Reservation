import test from "node:test";
import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { parseOrder, quote, assertRepeat, view } from "./contract.js";
import { gateway } from "../payments/gateway.js";
import { OrderHistory } from "../../models/orderHistory.js";
import { once } from "node:events";
import express from "express";
import routes from "./routes.js";

const id = "0123456789abcdef01234567";
const products = [{ _id: id, price: 105.15, title: "Toast" }];
const fixture = {
  customerName: "Demo User",
  phoneNumber: "9000000000",
  mode: "Pickup",
  requestId: randomUUID(),
  paymentMethod: "Card",
  totalPrice: 315.45,
  items: [{ id, quantity: 3, price: 0, title: "Ignore me" }],
};
const credentials = { RAZORPAY_KEY_ID: "test", RAZORPAY_KEY_SECRET: "fixture" };
const order = {
  ...quote(parseOrder(fixture), products),
  _id: id,
  providerOrderId: "order_demo",
};
const payment = {
  id: "pay_example",
  order_id: "order_demo",
  amount: 31545,
  currency: "INR",
  captured: true,
  status: "captured",
  amount_refunded: 0,
};
const callback = {
  razorpay_order_id: "order_demo",
  razorpay_payment_id: "pay_example",
  razorpay_signature: createHmac("sha256", credentials.RAZORPAY_KEY_SECRET)
    .update("order_demo|pay_example")
    .digest("hex"),
};

test("menu controls pricing and immutable title snapshots", () => {
  assert.equal(order.items[0].price, 105.15);
  assert.equal(order.items[0].title, "Toast");
  assert.equal(order.status, "Pending payment");
  assert.throws(() => quote({ ...order, totalPrice: 5 }, products), {
    status: 409,
  });
  assert.throws(() => quote(order, [{ ...products[0], available: false }]), {
    status: 409,
  });
  assert.throws(
    () => parseOrder({ ...fixture, items: [{ id, quantity: 0 }] }),
    { status: 400 },
  );
  assert.throws(() => parseOrder({ ...fixture, requestId: "invalid" }), {
    status: 400,
  });
});

test("replay matches persisted line IDs and guest keys stay out of staff views", async () => {
  const stored = new OrderHistory(order);
  await stored.validate();
  assertRepeat(parseOrder(fixture), stored);
  assert.throws(
    () => assertRepeat({ ...fixture, phoneNumber: "9000000001" }, stored),
    { status: 409 },
  );
  assert.equal(view(stored).requestId, undefined);
  assert.equal(view(stored, true).providerOrderId, undefined);
  assert.equal(view({ status: "Processing" }).status, "New");
  assert.equal(view({ status: "Delivered" }).status, "Completed");
});

test("checkout creates provider order in paise and verifies signed captured payment", async () => {
  let sent;
  const provider = gateway(
    {
      orders: {
        create: async (payload) => {
          sent = payload;
          return { ...payload, id: "order_demo" };
        },
      },
      payments: { fetch: async () => payment },
    },
    credentials,
  );
  assert.equal(await provider.create(order), "order_demo");
  assert.deepEqual(sent, { receipt: id, currency: "INR", amount: 31545 });
  assert.equal(await provider.verify(order, callback), payment.id);
  await assert.rejects(
    provider.verify(order, { ...callback, razorpay_signature: "0".repeat(64) }),
    { status: 400 },
  );
  await assert.rejects(
    provider.verify(order, { ...callback, razorpay_order_id: "order_other" }),
    { status: 400 },
  );
});

test("rejects missing credentials, mismatched captures and refunds", async () => {
  assert.throws(() => gateway({}, {}), { status: 503 });
  for (const change of [
    { currency: "USD" },
    { amount: 1 },
    { order_id: "different" },
    { status: "authorized" },
    { captured: false },
    { amount_refunded: 100 },
  ]) {
    const provider = gateway(
      { payments: { fetch: async () => ({ ...payment, ...change }) } },
      credentials,
    );
    await assert.rejects(provider.verify(order, callback), { status: 409 });
  }
});

test("retry recovers a lost payment callback but blocks another charge while pending", async () => {
  const reconcile = (items) =>
    gateway(
      {
        orders: { fetchPayments: async () => ({ items }) },
      },
      credentials,
    ).reconcile(order);
  assert.equal(await reconcile([payment]), payment.id);
  assert.equal(await reconcile([{ status: "failed" }]), null);
  await assert.rejects(reconcile([{ status: "authorized" }]), { status: 409 });
});

test("signed webhook updates once and rejects mismatched or modified events", async (t) => {
  const previous = process.env.RAZORPAY_WEBHOOK_SECRET;
  process.env.RAZORPAY_WEBHOOK_SECRET = "fixture-hook";
  t.after(() => {
    if (previous === undefined) delete process.env.RAZORPAY_WEBHOOK_SECRET;
    else process.env.RAZORPAY_WEBHOOK_SECRET = previous;
  });
  const app = express();
  app.use(
    express.json({
      verify(req, _res, buf) {
        req.rawBody = buf;
      },
    }),
  );
  app.use(routes);
  app.use((err, _req, res, _next) => res.sendStatus(err.status || 500));
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const stored = { ...order, paymentDone: false };
  let updates = 0;
  t.mock.method(OrderHistory, "findOne", async (filter) =>
    filter.providerOrderId === stored.providerOrderId ? stored : null,
  );
  t.mock.method(OrderHistory, "findById", async () => stored);
  t.mock.method(OrderHistory, "findOneAndUpdate", async (filter, changes) => {
    if (
      filter.paymentDone !== stored.paymentDone ||
      filter.status !== stored.status
    )
      return null;
    updates++;
    return Object.assign(stored, changes.$set);
  });
  async function send(entity, suffix = "", event = "payment.captured") {
    const body = JSON.stringify(
      { event, payload: { payment: { entity } } },
      null,
      2,
    );
    const signature = createHmac("sha256", "fixture-hook")
      .update(body)
      .digest("hex");
    const response = await fetch(
      "http://127.0.0.1:" + server.address().port + "/webhook",
      {
        method: "POST",
        body: body + suffix,
        headers: {
          "Content-Type": "application/json",
          "X-Razorpay-Signature": signature,
        },
      },
    );
    return response.status;
  }
  assert.equal(await send(payment, " "), 400);
  assert.equal(await send(payment, "", "payment.authorized"), 204);
  assert.equal(await send({ ...payment, order_id: "order_unknown" }), 404);
  assert.equal(await send({ ...payment, amount: 123 }), 409);
  assert.equal(await send({ ...payment, currency: "USD" }), 409);
  assert.equal(updates, 0);
  assert.equal(await send(payment), 204);
  assert.equal(stored.status, "New");
  assert.equal(stored.paymentDone, true);
  stored.status = "Preparing";
  assert.equal(await send(payment), 204);
  assert.equal(stored.status, "Preparing");
  assert.equal(updates, 1);
});
