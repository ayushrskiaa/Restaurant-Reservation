import React, { useState, useRef, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  ShoppingBag,
  ArrowRight,
  ArrowUpRight,
  Menu,
  X,
  Plus,
  Minus,
  Search,
  Star,
  Clock3,
  CalendarDays,
  LayoutGrid,
  Sandwich,
  Soup,
  CakeSlice,
  Salad,
  Utensils,
  Check,
  ChevronLeft,
  Leaf,
} from "lucide-react";
import Staff from "./Staff";
import "./design.css";

const groups = [
  ["All dishes", LayoutGrid],
  ["Burgers", Sandwich],
  ["Bowls", Salad],
  ["Mains", Utensils],
  ["Soups", Soup],
  ["Desserts", CakeSlice],
];
const food = [
  [
    "Smoky BBQ Burger",
    325,
    "hero2.png",
    1,
    "Slow-roasted pulled pork, red cabbage slaw and smoky barbecue sauce.",
    4.9,
  ],
  [
    "Truffle Pomodoro",
    289,
    "dinner5.png",
    3,
    "Spaghetti tossed with basil, slow-cooked tomatoes and truffle oil.",
    4.8,
    true,
  ],
  [
    "Grilled Chicken Bowl",
    349,
    "about.png",
    2,
    "Charred chicken, sweet corn, cucumber, red cabbage and a lemon herb dressing.",
    4.9,
  ],
  [
    "Berry Cloud Cake",
    225,
    "dinner3.png",
    5,
    "Vanilla sponge, whipped mascarpone and fresh summer berries.",
    4.7,
    true,
  ],
  [
    "Peppercorn Steak",
    565,
    "dinner1.jpeg",
    3,
    "Flame-grilled steak with roasted baby potatoes and peppercorn jus.",
    4.9,
  ],
  [
    "Garden Vegetable Soup",
    195,
    "dinner4.png",
    4,
    "Seasonal vegetables simmered with herbs and olive oil.",
    4.6,
    true,
  ],
  [
    "Maple Pancakes",
    245,
    "hero1.png",
    5,
    "Fluffy pancakes with maple syrup and a pat of salted butter.",
    4.8,
  ],
  [
    "Chilli Butter Chicken",
    369,
    "whoweare.png",
    2,
    "Tandoori chicken in a velvety tomato and fenugreek gravy.",
    4.9,
  ],
].map(([title, price, file, group, desc, rating, veg], id) => ({
  id,
  title,
  price,
  img: typeof photos === "undefined" ? "/" + file : photos["/" + file],
  group,
  desc,
  rating,
  veg,
}));
function Panel({ title, close, children }) {
  const ref = useRef();
  useEffect(() => {
    const el = ref.current;
    el.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      el.close();
      document.body.style.overflow = "";
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="panel">
        <div className="row">
          <h2>{title}</h2>
          <button className="icon" aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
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
function App() {
  const [panel, set] = useState(""),
    [dish, choose] = useState(food[2]),
    [cat, filter] = useState(0),
    [query, search] = useState(""),
    [veg, toggle] = useState(false),
    [bag, update] = useState(() => {
      try {
        return JSON.parse(localStorage.getItem("ol-demo-bag") || "{}");
      } catch {
        return {};
      }
    }),
    [orders, record] = useState([]),
    [staff, showStaff] = useState(location.hash === "#staff"),
    [mode, select] = useState("Delivery"),
    [booking, book] = useState("");
  useEffect(() => {
    try {
      localStorage.setItem("ol-demo-bag", JSON.stringify(bag));
    } catch {}
  }, [bag]);
  useEffect(() => {
    const change = () => {
      showStaff(location.hash === "#staff");
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  const items = food
      .filter((d) => bag[d.id])
      .map((d) => ({ ...d, qty: bag[d.id] })),
    count = items.reduce((s, d) => s + d.qty, 0),
    total = items.reduce((s, d) => s + d.qty * d.price, 0);
  const change = (id, n) =>
    update((old) => ({ ...old, [id]: Math.max(0, (old[id] || 0) + n) }));
  const close = () => set("");
  const details = (d) => {
    choose(d);
    set("dish");
  };
  const menu = () => {
    close();
    document
      .getElementById("dishes")
      .scrollIntoView({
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
  if (staff)
    return <Staff orders={orders} onExit={() => (location.hash = "menu")} />;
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
        <section
          className="hero"
          onPointerMove={(e) => {
            if (e.pointerType === "mouse") {
              const r = e.currentTarget.getBoundingClientRect();
              e.currentTarget.style.setProperty(
                "--dx",
                ((e.clientX - r.x) / r.width - 0.5) * 22 + "px",
              );
              e.currentTarget.style.setProperty(
                "--dy",
                ((e.clientY - r.y) / r.height - 0.5) * 18 + "px",
              );
            }
          }}
        >
          <div className="copy">
            <div className="meta">
              <span className="pulse" />
              Open now <i /> <Clock3 size={15} /> 25–35 min delivery
            </div>
            <h1>
              Fresh food.
              <br />
              <em>Full of flavor.</em>
            </h1>
            <p>
              Seasonal ingredients, bold flavors, and dishes made from scratch.
              Delivered to you or served at our table.
            </p>
            <div className="ctas">
              <button className="pill lime" onClick={menu}>
                Explore menu <ArrowRight size={19} />
              </button>
              <button className="reserve" onClick={() => set("book")}>
                <CalendarDays size={18} />
                Book a table
              </button>
            </div>
          </div>
          <div className="art">
            <div className="rings" />
            <svg
              className="herbs"
              viewBox="0 0 600 500"
              fill="none"
              stroke="#dafa79"
              strokeWidth="4"
              strokeLinecap="round"
            >
              <path d="M100 74l-18 -22M124 58l-6 -26M78 96L51 86M503 355q38 -3 56 -49q-48 1 -56 49l34 -31M499 378q43 -15 68 12q-34 19 -68 -12l38 4M54 306q-25 -20 -19 -55q34 22 19 55l-9 -28" />
              <circle cx="543" cy="174" r="4" />
              <circle cx="63" cy="344" r="5" />
            </svg>
            <button
              className="plate"
              aria-label="View grilled chicken bowl"
              onClick={() => details(food[2])}
            >
              <img
                src={food[2].img}
                alt="Grilled chicken bowl with fresh vegetables"
              />
            </button>
            <span className="note">
              Chef’s pick
              <svg viewBox="0 0 90 52">
                <path
                  d="M83 3Q72 43 9 38M24 25L6 38L23 49"
                  fill="none"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeWidth="3"
                />
              </svg>
            </span>
            <button className="feature" onClick={() => details(food[2])}>
              <span>
                Grilled Chicken Bowl
                <small>
                  ₹349 <i /> <Star size={14} fill="#fac34c" color="#fac34c" />
                  4.9
                </small>
              </span>
              <span className="round">
                <ArrowUpRight size={21} />
              </span>
            </button>
          </div>
        </section>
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
              {groups.map(([name, Icon], i) => (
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
                  <span>
                    <Star size={14} fill="#ffc542" color="#ffc542" />
                    {d.rating}
                  </span>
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
          {!filtered.length && (
            <p>
              No dishes match.{" "}
              <button
                onClick={() => {
                  search("");
                  filter(0);
                  toggle(false);
                }}
              >
                Clear filters
              </button>
            </p>
          )}
        </section>
      </main>
      <footer>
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
              dish: dish.title,
              checkout: "Checkout",
              orders: "My orders",
              book: "Book a table",
              booked: "Table reserved",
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
                      <strong>₹{d.price * d.qty}</strong>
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
            <form
              onSubmit={(e) => {
                e.preventDefault();
                record([
                  {
                    id: 8101 + orders.length,
                    name: e.target.elements.guest.value,
                    items,
                    total,
                    mode,
                  },
                  ...orders,
                ]);
                update({});
                set("done");
              }}
            >
              <div className="cats">
                {["Delivery", "Pickup"].map((m) => (
                  <button
                    type="button"
                    key={m}
                    aria-pressed={m === mode}
                    onClick={() => select(m)}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <label>
                Name
                <input name="guest" required defaultValue="Aarav" />
              </label>
              {mode === "Delivery" && (
                <label>
                  Delivery address
                  <input required defaultValue="12 Park Road, Bengaluru" />
                </label>
              )}
              <p>Demo checkout · No payment or delivery will be made.</p>
              <button className="pill wide">Place demo order · ₹{total}</button>
              <button type="button" onClick={() => set("cart")}>
                <ChevronLeft />
                Edit cart
              </button>
            </form>
          )}
          {["done", "orders"].includes(panel) && (
            <>
              {!orders.length && <p>No orders yet in this preview.</p>}
              {orders.map((o) => (
                <div className="ticket" key={o.id}>
                  <b>
                    #{o.id} · {o.mode} · ₹{o.total}
                  </b>
                  <p>
                    {o.items.map((i) => i.qty + " × " + i.title).join(", ")}
                  </p>
                </div>
              ))}
              {orders.length > 0 && (
                <a href="#staff" className="pill wide" onClick={close}>
                  View in staff queue <ArrowUpRight />
                </a>
              )}
              <button className="wide" onClick={menu}>
                Back to menu
              </button>
            </>
          )}
          {panel === "book" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.target);
                book(
                  f.get("date") +
                    " · " +
                    f.get("time") +
                    " · Party of " +
                    f.get("size"),
                );
                set("booked");
              }}
            >
              <label>
                Guests
                <select name="size" defaultValue="2">
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </label>
              <label>
                Date
                <input
                  name="date"
                  type="date"
                  min={new Date().toLocaleDateString("sv-SE")}
                  required
                />
              </label>
              <label>
                Time
                <select name="time">
                  {["12:30 pm", "1:30 pm", "6:30 pm", "7:30 pm", "8:30 pm"].map(
                    (t) => (
                      <option key={t}>{t}</option>
                    ),
                  )}
                </select>
              </label>
              <p>Preview only · No real reservation will be made.</p>
              <button className="pill wide">Reserve demo table</button>
            </form>
          )}
          {panel === "booked" && (
            <>
              <p>{booking}</p>
              <button className="pill" onClick={close}>
                <Check />
                Done
              </button>
            </>
          )}
        </Panel>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
