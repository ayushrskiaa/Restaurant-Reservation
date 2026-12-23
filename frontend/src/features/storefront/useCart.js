import { useState, useEffect } from "react";
const key = "orderlytics.cart.v2";
function read() {
  try {
    return Object.fromEntries(
      Object.entries(JSON.parse(localStorage.getItem(key) || "{}")).filter(
        ([, n]) => Number.isInteger(n) && n > 0 && n <= 99,
      ),
    );
  } catch {
    return {};
  }
}
export default function useCart(food) {
  const [bag, update] = useState(read);
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(bag));
    } catch {
      /* Browsing without persistent storage. */
    }
  }, [bag]);
  const items = food
    .filter((d) => bag[d.id])
    .map((d) => ({ ...d, qty: bag[d.id] }));
  const count = items.reduce((sum, d) => sum + d.qty, 0);
  const total =
    items.reduce((sum, d) => sum + Math.round(d.price * 100) * d.qty, 0) / 100;
  function change(id, n) {
    update((old) => ({
      ...old,
      [id]: Math.min(99, Math.max(0, (old[id] || 0) + n)),
    }));
  }
  return { bag, items, count, total, change, clear: () => update({}) };
}
