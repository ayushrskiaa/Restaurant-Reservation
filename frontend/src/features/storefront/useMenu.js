import { useState, useEffect } from "react";
import { api } from "../../lib/api";
export default function useMenu() {
  const [food, load] = useState([]),
    [loading, wait] = useState(true),
    [error, fail] = useState(""),
    [version, set] = useState(0);
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    wait(true);
    fail("");
    api("/products", { signal: controller.signal })
      .then(({ products }) => {
        if (active)
          load(
            products
              .filter((d) => d.title && d.price > 0)
              .map((d) => ({
                id: d._id,
                title: d.title,
                group: d.category || "Other",
                veg: d.veg === true,
                img: d.image || "/about.png",
                desc: d.description || d.offer || d.category,
                price: d.price,
                featured: d.featured,
              })),
          );
      })
      .catch((e) => {
        if (active) fail(e.message);
      })
      .finally(() => {
        if (active) wait(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [version]);
  return { food, error, loading, retry: () => set((i) => i + 1) };
}
