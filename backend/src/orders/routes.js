import { Router } from "express";
import { OrderHistory as Orders } from "../../models/orderHistory.js";
import Product from "../../models/product.js";
import { requireStaff } from "../auth.js";
import {
  fail,
  gateway,
  webhookCapture,
  checkCapture,
} from "../payments/gateway.js";
import {
  parseOrder,
  quote,
  assertRepeat,
  view,
  isId,
  requestKey,
  pending,
  cash,
  normalizeStatus,
} from "./contract.js";

const router = Router();
const route = (handler) => (req, res, next) => handler(req, res).catch(next);
router.use((_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

async function saveOnce(input) {
  const existing = await Orders.findOne({ requestId: input.requestId });
  if (existing) return { order: existing, created: false };
  const products = await Product.find({
    _id: { $in: input.items.map((item) => item.id) },
  }).lean();
  try {
    return {
      order: await Orders.create(quote(input, products)),
      created: true,
    };
  } catch (error) {
    if (error.code !== 11000) throw error;
    const order = await Orders.findOne({ requestId: input.requestId });
    if (!order) throw error;
    return { order, created: false };
  }
}

// Lease provider creation so concurrent retries never hand out two checkout IDs.
async function provision(order, provider) {
  const until = new Date(Date.now() + 60000);
  const filter = {
    _id: order._id,
    status: pending,
    providerOrderId: { $exists: false },
  };
  const lease = await Orders.findOneAndUpdate(
    {
      ...filter,
      $or: [
        { provisioningUntil: { $exists: false } },
        { provisioningUntil: { $lte: new Date() } },
      ],
    },
    { $set: { provisioningUntil: until } },
  );
  if (!lease)
    fail(409, "Checkout is being prepared. Retry the same order shortly.");
  const owner = { ...filter, provisioningUntil: until };
  try {
    const providerOrderId = await provider.create(order);
    const saved = await Orders.findOneAndUpdate(
      owner,
      {
        $set: { providerOrderId },
        $unset: { provisioningUntil: 1 },
      },
      { new: true },
    );
    if (!saved) fail(409, "Checkout changed. Retry with the same order.");
    return saved;
  } catch (error) {
    await Orders.updateOne(owner, { $unset: { provisioningUntil: 1 } });
    throw error;
  }
}

async function markPaid(order, providerPaymentId) {
  const updated = await Orders.findOneAndUpdate(
    {
      _id: order._id,
      providerOrderId: order.providerOrderId,
      paymentDone: false,
      status: pending,
    },
    { $set: { providerPaymentId, paymentDone: true, status: "New" } },
    { new: true },
  );
  if (updated) return updated;
  const latest = await Orders.findById(order._id);
  if (latest?.paymentDone && latest.providerPaymentId === providerPaymentId)
    return latest;
  fail(409, "This payment does not match the order.");
}

router.post(
  "/",
  route(async (req, res) => {
    const input = parseOrder(req.body ?? {});
    const provider = input.paymentMethod === cash ? null : gateway();
    const result = await saveOnce(input);
    let { order } = result;
    if (!result.created) assertRepeat(input, order);
    let payment;
    if (order.status === pending) {
      if (!order.providerOrderId) order = await provision(order, provider);
      else {
        const paid = await provider.reconcile(order);
        if (paid) order = await markPaid(order, paid);
      }
      if (!order.paymentDone) payment = provider.checkout(order);
    }
    res
      .status(result.created ? 201 : 200)
      .json({ order: view(order, true), payment });
  }),
);

router.post(
  "/webhook",
  route(async (req, res) => {
    const payment = webhookCapture(
      req.rawBody,
      req.get("X-Razorpay-Signature"),
    );
    if (payment) {
      const order = await Orders.findOne({ providerOrderId: payment.order_id });
      if (!order) fail(404, "Payment order not found.");
      await markPaid(order, checkCapture(order, payment, payment.id));
    }
    res.sendStatus(204);
  }),
);

router.post(
  "/verify",
  route(async (req, res) => {
    const order = await Orders.findOne({
      requestId: requestKey(req.body?.requestId),
    });
    if (!order?.providerOrderId) fail(404, "Payment order not found.");
    const payment = await gateway().verify(order, req.body);
    res.json({ order: view(await markPaid(order, payment), true) });
  }),
);

router.post(
  "/mine",
  route(async (req, res) => {
    const ids = req.body?.requestIds;
    if (!Array.isArray(ids) || ids.length > 50)
      fail(400, "Provide up to 50 order keys.");
    const orders = await Orders.find({
      requestId: { $in: ids.map(requestKey) },
    }).sort({ createdAt: -1 });
    res.json({ orders: orders.map((order) => view(order, true)) });
  }),
);

router.get(
  "/",
  requireStaff,
  route(async (_req, res) => {
    const orders = await Orders.find({ status: { $ne: pending } }).sort({
      createdAt: -1,
    });
    res.json({ orders: orders.map((order) => view(order)) });
  }),
);

const nextStatus = new Map([
  ["New", "Preparing"],
  ["Preparing", "Ready"],
  ["Ready", "Completed"],
]);
router.patch(
  "/:id/status",
  requireStaff,
  route(async (req, res) => {
    if (!isId(req.params.id)) fail(400, "Invalid order ID.");
    const order = await Orders.findById(req.params.id);
    if (!order || order.status === pending) fail(404, "Order not found.");
    const current = normalizeStatus(order.status);
    const status = req.body?.status;
    if (
      typeof status !== "string" ||
      (!nextStatus.has(current) && current !== "Completed")
    ) {
      fail(400, "Invalid status.");
    }
    if (current === status) return res.json({ order: view(order) });
    if (nextStatus.get(current) !== status)
      fail(409, "Invalid status transition.");
    const changes = { status };
    if (status === "Completed" && order.paymentMethod === cash)
      changes.paymentDone = true;
    const updated = await Orders.findOneAndUpdate(
      { _id: order._id, status: order.status },
      { $set: changes },
      { new: true },
    );
    if (!updated) fail(409, "The order changed. Refresh your queue.");
    res.json({ order: view(updated) });
  }),
);

export default router;
