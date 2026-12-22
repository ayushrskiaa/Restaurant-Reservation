import React, { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bike,
  Check,
  ChefHat,
  CircleCheck,
  Clock3,
  CookingPot,
  ReceiptText,
  Search,
  ShoppingBag,
  Utensils,
  Undo2,
} from "lucide-react";
import "./staff.css";

const stages = ["New", "Preparing", "Ready", "Completed"];
const actions = ["Accept order", "Mark ready", "Complete order"];
const dishes = [
  ["Smoky chicken burger", 320],
  ["House fries", 130],
  ["Basil lemonade", 110],
  ["Pesto linguine", 390],
  ["Margherita pizza", 440],
  ["Iced latte", 180],
  ["Paneer tikka bowl", 340],
  ["Double chocolate brownie", 190],
];
const examples = [
  [
    1842,
    "Anika Shah",
    "Delivery",
    0,
    4,
    [
      [0, 2],
      [1, 1],
      [2, 2],
    ],
    "No onions in either burger.",
  ],
  [
    1843,
    "Kabir Singh",
    "Pickup",
    0,
    1,
    [
      [4, 1],
      [2, 1],
    ],
  ],
  [
    1839,
    "Leah D’Costa",
    "Table 04",
    1,
    19,
    [
      [3, 1],
      [4, 1],
      [5, 2],
    ],
  ],
  [
    1841,
    "Ishaan Roy",
    "Delivery",
    1,
    8,
    [
      [6, 1],
      [7, 1],
    ],
    "Pack the dressing separately.",
  ],
  [
    1838,
    "Priya Jain",
    "Pickup",
    2,
    22,
    [
      [6, 2],
      [2, 2],
    ],
  ],
  [
    1840,
    "Manav Mehta",
    "Table 08",
    2,
    11,
    [
      [1, 2],
      [5, 2],
      [7, 1],
    ],
  ],
  [1837, "Asha Das", "Pickup", 3, 28, [[4, 2]]],
].map(([id, name, mode, stage, age, lines, note]) => {
  const items = lines.map(([i, qty]) => ({
    title: dishes[i][0],
    price: dishes[i][1],
    qty,
  }));
  return {
    id,
    name,
    mode,
    stage,
    age,
    items,
    note,
    total: items.reduce((sum, x) => sum + x.qty * x.price, 0),
    key: "seed" + id,
  };
});
const money = (n) => "₹" + Number(n).toLocaleString("en-IN");

export default function Staff({ onExit, orders = [] }) {
  const [updates, setUpdates] = useState({});
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [archive, setArchive] = useState(false);
  const [change, setChange] = useState(null);
  const all = [
    ...orders.map((o) => ({ ...o, stage: 0, key: "guest" + o.id })),
    ...examples,
  ].map((o) => ({ ...o, stage: updates[o.key] ?? o.stage }));
  const matches = all.filter((o) =>
    [o.id, o.mode, o.name, ...o.items.map((i) => i.title)]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase().replace(/^#/, "")),
  );
  const lanes = archive
    ? [3]
    : filter === "All"
      ? [0, 1, 2]
      : [stages.indexOf(filter)];
  function advance(o) {
    setUpdates((prev) => ({ ...prev, [o.key]: o.stage + 1 }));
    setChange(o);
  }
  return (
    <div className="staff">
      <div className="staff-bar">
        <div className="staff-width">
          <strong>
            <ChefHat size={26} />
            Orderlytics
          </strong>
          <span>Kitchen display</span>
          <button onClick={onExit}>
            <ArrowLeft size={16} />
            Storefront
          </button>
        </div>
      </div>
      <div className="staff-width staff-main">
        <div className="staff-title">
          <div>
            <small>
              Demo service · {all.filter((o) => o.stage < 3).length} open orders
            </small>
            <h1>{archive ? "Completed orders" : "Order queue"}</h1>
          </div>
          <button
            className="staff-switch"
            onClick={() => {
              setArchive(!archive);
              setFilter("All");
              setQuery("");
            }}
          >
            {archive ? <ReceiptText size={18} /> : <CircleCheck size={18} />}
            {archive
              ? "Back to queue"
              : "Completed (" + all.filter((o) => o.stage === 3).length + ")"}
          </button>
        </div>
        <div className="staff-tools">
          {!archive && (
            <div className="staff-filter">
              {["All", ...stages.slice(0, 3)].map((label) => (
                <button
                  key={label}
                  aria-pressed={label === filter}
                  onClick={() => setFilter(label)}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          <label>
            <Search size={18} />
            <input
              type="search"
              aria-label="Search orders"
              placeholder="Order number, name or dish"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
        </div>
        <div className="staff-board">
          {lanes.map((stage) => {
            const tickets = matches.filter((o) => o.stage === stage);
            const Icon = [ReceiptText, CookingPot, Check, CircleCheck][stage];
            return (
              <div className="staff-lane" key={stage} data-lane={stage}>
                <h2>
                  <i>
                    <Icon size={18} />
                  </i>
                  {stages[stage]} <span>{tickets.length}</span>
                </h2>
                {!tickets.length && (
                  <div className="staff-empty">
                    {query ? "No matches" : "No orders here"}
                  </div>
                )}
                {tickets.map((o) => {
                  const Mode = /table|dine/i.test(o.mode)
                    ? Utensils
                    : /delivery/i.test(o.mode)
                      ? Bike
                      : ShoppingBag;
                  return (
                    <article key={o.key}>
                      <div className="staff-meta">
                        <b>#{String(o.id).replace(/^#/, "")}</b>
                        {!archive && (
                          <span
                            className={
                              o.age > 15 && stage === 1 ? "staff-late" : ""
                            }
                          >
                            <Clock3 size={14} />
                            {o.age ? o.age + " min" : "Just in"}
                          </span>
                        )}
                      </div>
                      <div className="staff-name">
                        {o.name || "Guest"}{" "}
                        <span>
                          <Mode size={15} />
                          {o.mode}
                        </span>
                      </div>
                      <div className="staff-lines">
                        {o.items.map((item, i) => (
                          <div key={i}>
                            <b>{item.qty}</b>
                            {item.title}
                            <span>{money(item.price * item.qty)}</span>
                          </div>
                        ))}
                        {o.note && <aside>{o.note}</aside>}
                      </div>
                      <div className="staff-bottom">
                        <b>{money(o.total)}</b>
                        {!archive && (
                          <button
                            aria-label={actions[stage] + " #" + o.id}
                            onClick={() => advance(o)}
                          >
                            {actions[stage]}
                            {stage === 2 ? (
                              <Check size={16} />
                            ) : (
                              <ArrowRight size={16} />
                            )}
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
      {change && (
        <div className="staff-notice" role="status">
          #{String(change.id).replace(/^#/, "")} · {stages[change.stage + 1]}
          <button
            onClick={() => {
              setUpdates((prev) => ({ ...prev, [change.key]: change.stage }));
              setChange(null);
            }}
          >
            <Undo2 size={16} />
            Undo
          </button>
          <button aria-label="Dismiss update" onClick={() => setChange(null)}>
            ×
          </button>
        </div>
      )}
    </div>
  );
}
