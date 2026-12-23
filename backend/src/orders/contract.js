import validator from "validator";
import { fail } from "../payments/gateway.js";

export const pending = "Pending payment";
export const cash = "Cash on Delivery";
export const isId = (id) => typeof id === "string" && validator.isMongoId(id);
export function requestKey(id) {
  if (typeof id !== "string" || !validator.isUUID(id, 4))
    fail(400, "Provide a random UUID v4 requestId.");
  return id.toLowerCase();
}

function text(value, min, max, field) {
  if (
    typeof value !== "string" ||
    value.trim().length < min ||
    value.trim().length > max
  ) {
    fail(400, "Enter a valid " + field + ".");
  }
  return value.trim();
}

function paise(price) {
  const value = Math.round(price * 100);
  if (
    typeof price !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 1 ||
    Math.abs(value - price * 100) > 1e-6
  )
    fail(400, "Invalid price.");
  return value;
}

export function parseOrder(body) {
  const { mode, paymentMethod, items, phoneNumber } = body;
  if (
    !["Pickup", "Delivery"].includes(mode) ||
    ![cash, "Card", "UPI"].includes(paymentMethod)
  ) {
    fail(400, "Choose a fulfilment and payment method.");
  }
  if (typeof phoneNumber !== "string" || !/^\d{10}$/.test(phoneNumber))
    fail(400, "Enter a 10-digit phone number.");
  if (!Array.isArray(items) || !items.length || items.length > 100)
    fail(400, "Choose 1 to 100 dishes.");
  const lines = items.map((item) => {
    if (
      !isId(item?.id) ||
      !Number.isInteger(item.quantity) ||
      item.quantity < 1 ||
      item.quantity > 99
    ) {
      fail(400, "Invalid menu item or quantity.");
    }
    return { id: item.id.toLowerCase(), quantity: item.quantity };
  });
  if (new Set(lines.map((line) => line.id)).size !== lines.length)
    fail(400, "Duplicate dish.");
  return {
    requestId: requestKey(body.requestId),
    paymentMethod,
    mode,
    phoneNumber,
    customerName: text(body.customerName, 2, 100, "name"),
    address:
      mode === "Pickup"
        ? "Pickup"
        : text(body.address, 5, 300, "delivery address"),
    items: lines,
    totalPrice: paise(body.totalPrice) / 100,
  };
}

export function quote(input, products) {
  const catalog = new Map(
    products.map((product) => [String(product._id), product]),
  );
  let sum = 0;
  const items = input.items.map((line) => {
    const product = catalog.get(line.id);
    if (!product?.title || product.available === false)
      fail(409, "A dish is unavailable. Refresh your cart.");
    const price = paise(product.price);
    sum += price * line.quantity;
    return { ...line, title: product.title, price: price / 100 };
  });
  if (sum !== paise(input.totalPrice))
    fail(409, "Prices have changed. Refresh your cart.");
  return {
    ...input,
    items,
    totalPrice: sum / 100,
    status: input.paymentMethod === cash ? "New" : pending,
  };
}

export function assertRepeat(input, stored) {
  const quantities = new Map(
    stored.items.map((line) => [line.id, line.quantity]),
  );
  if (
    [
      "customerName",
      "phoneNumber",
      "address",
      "mode",
      "totalPrice",
      "paymentMethod",
    ].some((key) => input[key] !== stored[key]) ||
    input.items.length !== stored.items.length ||
    input.items.some((line) => quantities.get(line.id) !== line.quantity)
  ) {
    fail(409, "This request ID already belongs to a different order.");
  }
}

const legacy = new Map([
  ["Processing", "New"],
  ["Out for Delivery", "Ready"],
  ["Delivered", "Completed"],
]);
export const normalizeStatus = (status) => legacy.get(status) ?? status;
export function view(order, guest = false) {
  const {
    _id,
    customerName,
    phoneNumber,
    address,
    createdAt,
    items,
    totalPrice,
    paymentMethod,
  } = order;
  return {
    _id,
    customerName,
    phoneNumber,
    address,
    createdAt,
    items,
    totalPrice,
    paymentMethod,
    mode: order.mode ?? "Delivery",
    paymentDone: Boolean(order.paymentDone),
    status: normalizeStatus(order.status),
    ...(guest && { requestId: order.requestId }),
  };
}
