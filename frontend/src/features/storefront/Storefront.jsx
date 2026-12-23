import { useState } from "react";
import {
  ShoppingBag,
  ArrowRight,
  ArrowUpRight,
  Menu,
  Plus,
  Minus,
  Search,
  LayoutGrid,
  Sandwich,
  Soup,
  CakeSlice,
  Salad,
  Utensils,
  Leaf,
} from "lucide-react";
import Hero from "./Hero";
import Panel from "./Panel";
import Help from "./Help";
import useMenu from "./useMenu";
import useCart from "./useCart";
import { Checkout, Orders, Booking } from "../checkout";
function Brand() {
  return (
    <span className="brand">
      <svg width="38" height="38" viewBox="0 0 40 40" fill="none">
        <rect width="40" height="40" rx="13" fill="#084935" />
        <path
          d="M8 21h24a12 12 0 0 1-24 0M19 18Q18 9 10 10Q10 18 19 18M21 18Q20 7 31 6Q31 17 21 18"
          fill="#dcfb82"
        />
      </svg>
      Orderlytics
    </span>
  );
}

const icons = {
  Burgers: Sandwich,
  Bowls: Salad,
  Soups: Soup,
  Desserts: CakeSlice,
};
export default function Storefront() {
  const { food, error, loading, retry } = useMenu();
  const { items, total, count, bag, change, clear } = useCart(food);
  const [panel, set] = useState(
      location.pathname === "/success"
        ? "orders"
        : location.pathname.toLowerCase() === "/checkout"
          ? "cart"
          : "",
    ),
    [dish, choose] = useState(null),
    [cat, filter] = useState(""),
    [query, search] = useState(""),
    [veg, toggle] = useState(false);
  const groups = [
    ["All dishes", LayoutGrid, ""],
    ...Array.from(new Set(food.map((d) => d.group)), (g) => [
      g,
      Object.hasOwn(icons, g) ? icons[g] : Utensils,
      g,
    ]),
  ];
  const close = () => set("");
  const details = (d) => {
    choose(d);
    set("dish");
  };
  const menu = () => {
    close();
    document.getElementById("dishes").scrollIntoView({
      behavior: matchMedia("(prefers-reduced-motion:reduce)").matches
        ? "auto"
        : "smooth",
    });
  };
  const filtered = food.filter(
    (d) =>
      (!cat || cat === d.group) &&
      (!veg || d.veg) &&
      d.title.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const qty = (d) => (
    <span className="qty">
      <button
        aria-label={"Remove one " + d.title}
        onClick={() => change(d.id, -1)}
      >
        <Minus />
      </button>
      {bag[d.id]}
      <button aria-label={"Add one " + d.title} onClick={() => change(d.id, 1)}>
        <Plus />
      </button>
    </span>
  );
  const links = (
    <>
      <button onClick={menu}>Menu</button>
      <button onClick={() => set("book")}>Book a table</button>
      <button onClick={() => set("orders")}>My orders</button>
      <a href="#staff" onClick={close}>
        Staff view <ArrowUpRight size={15} />
      </a>
    </>
  );
  return (
    <div className="store">
      <header>
        <Brand />
        <nav>{links}</nav>
        <div className="actions">
          <button className="pill" onClick={() => set("cart")}>
            <ShoppingBag size={18} /> Cart <b>{count}</b>
          </button>
          <button
            className="hamb icon"
            aria-label="Navigation"
            onClick={() => set("nav")}
          >
            <Menu />
          </button>
        </div>
      </header>
      <main>
        <Hero
          featured={food.find((d) => d.featured) || food[0]}
          details={details}
          menu={menu}
          set={set}
        />
        <section id="dishes">
          <div className="row heading">
            <h2>
              Our menu<span>.</span>
            </h2>
            <label className="search">
              <Search size={19} />
              <input
                type="search"
                aria-label="Search dishes"
                placeholder="Search dishes…"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
            </label>
          </div>
          <div className="filters">
            <div className="cats">
              {groups.map(([name, Icon, i]) => (
                <button
                  key={name}
                  aria-pressed={cat === i}
                  onClick={() => filter(i)}
                >
                  <Icon size={17} />
                  {name}
                </button>
              ))}
            </div>
            <button
              className="veg"
              aria-pressed={veg}
              onClick={() => toggle(!veg)}
            >
              <Leaf size={17} /> Veg only <span />
            </button>
          </div>
          <div className="grid">
            {filtered.map((d) => (
              <article key={d.id}>
                <button className="photo" onClick={() => details(d)}>
                  <img alt={d.title} src={d.img} />
                </button>
                <div className="row">
                  <div>
                    <button className="name" onClick={() => details(d)}>
                      {d.title}
                    </button>
                    <strong>₹{d.price}</strong>
                  </div>
                  {bag[d.id] ? (
                    qty(d)
                  ) : (
                    <button
                      className="round"
                      aria-label={"Add " + d.title}
                      onClick={() => change(d.id, 1)}
                    >
                      <Plus />
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
          {loading ? (
            <p role="status">Loading menu…</p>
          ) : error ? (
            <p role="alert">
              {error} <button onClick={retry}>Retry</button>
            </p>
          ) : food.length === 0 ? (
            <p>No dishes are available right now.</p>
          ) : (
            !filtered.length && (
              <p>
                No dishes match.{" "}
                <button
                  onClick={() => {
                    search("");
                    filter("");
                    toggle(false);
                  }}
                >
                  Clear filters
                </button>
              </p>
            )
          )}
        </section>
      </main>
      <footer>
        {import.meta.env.VITE_ENABLE_CHAT === "true" && (
          <button onClick={() => set("help")}>Ask a question</button>
        )}
        <Brand />
        <a href="#staff">
          Staff view <ArrowUpRight size={16} />
        </a>
      </footer>
      {count > 0 && (
        <button className="pill floating" onClick={() => set("cart")}>
          {count} in cart · ₹{total} <ArrowRight size={18} />
        </button>
      )}
      {panel && (
        <Panel
          title={
            {
              nav: "Explore",
              cart: "Your cart",
              dish: dish?.title,
              checkout: "Checkout",
              orders: "My orders",
              book: "Book a table",
              help: "Ask the restaurant",
              done: "Order received",
            }[panel]
          }
          close={close}
        >
          {panel === "nav" && <div className="links">{links}</div>}
          {panel === "dish" && (
            <>
              <img className="detail" src={dish.img} alt={dish.title} />
              <p>{dish.desc}</p>
              <button
                className="pill wide"
                onClick={() => {
                  change(dish.id, 1);
                  set("cart");
                }}
              >
                Add to cart · ₹{dish.price}
                <Plus />
              </button>
            </>
          )}
          {panel === "cart" &&
            (count ? (
              <>
                {items.map((d) => (
                  <div key={d.id} className="line">
                    <img src={d.img} alt="" />
                    <div>
                      {d.title}
                      <strong>
                        ₹{Math.round(d.price * d.qty * 100) / 100}
                      </strong>
                    </div>
                    {qty(d)}
                  </div>
                ))}
                <button className="pill wide" onClick={() => set("checkout")}>
                  Checkout · ₹{total}
                  <ArrowRight />
                </button>
              </>
            ) : (
              <>
                <p>Your cart is empty.</p>
                <button className="pill" onClick={menu}>
                  Explore menu
                </button>
              </>
            ))}

          {panel === "checkout" && (
            <Checkout
              items={items}
              total={total}
              onBack={() => set("cart")}
              onSuccess={() => {
                clear();
                set("done");
              }}
            />
          )}
          {panel === "done" && (
            <>
              <p>Your order was received. Follow its progress in My orders.</p>
              <button className="pill wide" onClick={() => set("orders")}>
                My orders
              </button>
            </>
          )}
          {panel === "orders" && <Orders />}
          {panel === "book" && <Booking />}
          {panel === "help" && <Help />}
        </Panel>
      )}
    </div>
  );
}
