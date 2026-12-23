import { useState } from "react";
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
} from "lucide-react";
import PropTypes from "prop-types";
import useService from "./useService";
import MenuManager from "./MenuManager";
import "./staff.css";

const stages = ["New", "Preparing", "Ready", "Completed"];
const actions = ["Accept order", "Mark ready", "Complete order"];

const money = (n) => "₹" + Number(n).toLocaleString("en-IN");
const date = (value) =>
  new Date(value).toLocaleDateString("en-IN", {
    dateStyle: "medium",
    timeZone: "Asia/Kolkata",
  });
const time = (value) =>
  new Date(value).toLocaleTimeString("en-IN", {
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });
const pages = ["Queue", "History", "Bookings", "Menu"];

export default function Staff({ onExit }) {
  const [page, setPage] = useState("Queue");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const archive = page === "History";
  const bookings = page === "Bookings";
  const menu = page === "Menu";
  const {
    token,
    data,
    message,
    setMessage,
    busy,
    failure,
    refresh,
    login,
    logout,
    advance,
    saveDish,
  } = useService(bookings, menu);

  const search = query.trim().toLowerCase().replace(/^#/, "");
  const all = (data?.orders ?? [])
    .map((o) => ({
      ...o,
      id: o._id.slice(-6).toUpperCase(),
      stage: stages.indexOf(o.status),
      age: Math.max(
        0,
        Math.floor((Date.now() - Date.parse(o.createdAt)) / 60000),
      ),
    }))
    .sort(
      (a, b) =>
        (Date.parse(a.createdAt) - Date.parse(b.createdAt)) *
        (archive ? -1 : 1),
    );
  const matches = all.filter((o) =>
    [
      o._id,
      o.mode,
      o.customerName,
      o.phoneNumber,
      ...o.items.map((i) => i.title),
    ]
      .join(" ")
      .toLowerCase()
      .includes(search),
  );
  const completed = matches.filter((o) => o.status === "Completed");
  const gross = completed.reduce((total, o) => total + o.totalPrice, 0);
  const reservations = (data?.reservations ?? [])
    .filter((r) =>
      [r.firstName, r.lastName, r.phone, r.email, r.time, date(r.date)]
        .join(" ")
        .toLowerCase()
        .includes(search),
    )
    .sort(
      (a, b) =>
        Date.parse(a.date) - Date.parse(b.date) ||
        a.time.padStart(5, "0").localeCompare(b.time.padStart(5, "0")),
    );
  const lanes = archive
    ? [3]
    : filter === "All"
      ? [0, 1, 2]
      : [stages.indexOf(filter)];
  function navigate(next) {
    setPage(next);
    setQuery("");
    setFilter("All");
    setMessage("");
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
      {!token ? (
        <form className="staff-login" onSubmit={login}>
          <ChefHat size={36} />
          <h1>Staff sign in</h1>
          <label>
            Staff password
            <input
              required
              type="password"
              name="password"
              autoComplete="current-password"
            />
          </label>
          {message && <p role="alert">{message}</p>}
          <button disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
            <ArrowRight size={17} />
          </button>
        </form>
      ) : (
        <div className="staff-width staff-main">
          <div className="staff-title">
            <div>
              <small>
                {data
                  ? "Last synced " + time(data.synced) + " IST"
                  : "Staff workspace"}
              </small>
              <h1>
                {menu
                  ? "Menu management"
                  : archive
                    ? "Order history"
                    : bookings
                      ? "Table bookings"
                      : "Order queue"}
              </h1>
            </div>
            <button
              className="staff-switch"
              disabled={busy}
              onClick={() => {
                navigate("Queue");
                logout();
              }}
            >
              Sign out
            </button>
          </div>
          <div className="staff-tools">
            <div className="staff-filter">
              {pages.map((p) => (
                <button
                  key={p}
                  aria-pressed={p === page}
                  onClick={() => navigate(p)}
                >
                  {p}
                </button>
              ))}
            </div>
            <label>
              <Search size={18} />
              <input
                type="search"
                aria-label={
                  menu
                    ? "Search dishes"
                    : bookings
                      ? "Search bookings"
                      : "Search orders"
                }
                placeholder={
                  menu
                    ? "Dish or category"
                    : bookings
                      ? "Guest, phone or date"
                      : "Order number, name or dish"
                }
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
          </div>
          {failure && (
            <div className="staff-error" role="alert">
              {failure} {data ? "Showing the last synced records." : ""}
              <button onClick={refresh}>Retry</button>
            </div>
          )}
          {!data && !failure && (
            <p role="status">
              Loading {menu ? "menu" : bookings ? "bookings" : "orders"}…
            </p>
          )}
          {data &&
            (menu ? (
              <MenuManager
                products={data.products}
                search={search}
                saveDish={saveDish}
                busy={busy}
              />
            ) : bookings ? (
              <div className="staff-board">
                {!reservations.length && (
                  <div className="staff-empty">
                    {query ? "No matches" : "No reservations yet"}
                  </div>
                )}
                {reservations.map((r) => (
                  <article key={r._id}>
                    <div className="staff-meta">
                      <b>{r.time}</b>
                      <span>{date(r.date)}</span>
                    </div>
                    <div className="staff-name">
                      {r.firstName} {r.lastName}
                      <span>
                        {r.guests} {r.guests === 1 ? "guest" : "guests"}
                      </span>
                    </div>
                    <div className="staff-lines">
                      <a href={"tel:" + r.phone}>{r.phone}</a>
                      <a href={"mailto:" + r.email}>{r.email}</a>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <>
                {archive ? (
                  <div className="staff-summary">
                    <div>
                      Completed orders<b>{completed.length}</b>
                    </div>
                    <div>
                      Order value<b>{money(gross)}</b>
                    </div>
                    <div>
                      Average order
                      <b>
                        {completed.length
                          ? money(Math.round(gross / completed.length))
                          : "—"}
                      </b>
                    </div>
                  </div>
                ) : (
                  <div className="staff-stage">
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
                <div className="staff-board">
                  {lanes.map((stage) => {
                    const tickets = matches.filter((o) => o.stage === stage);
                    const Icon = [ReceiptText, CookingPot, Check, CircleCheck][
                      stage
                    ];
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
                            <article key={o._id}>
                              <div className="staff-meta">
                                <b>#{String(o.id).replace(/^#/, "")}</b>
                                {archive ? (
                                  <span>
                                    {date(o.createdAt)} · {time(o.createdAt)}
                                  </span>
                                ) : (
                                  <span
                                    className={
                                      o.age > 15 && stage === 1
                                        ? "staff-late"
                                        : ""
                                    }
                                  >
                                    <Clock3 size={14} />
                                    {o.age ? o.age + " min" : "Just in"}
                                  </span>
                                )}
                              </div>
                              <div className="staff-name">
                                {o.customerName || "Guest"}{" "}
                                <span>
                                  <Mode size={15} />
                                  {o.mode}
                                </span>
                              </div>
                              <div className="staff-lines">
                                {o.items.map((item, i) => (
                                  <div key={i}>
                                    <b>{item.quantity}</b>
                                    {item.title}
                                    <span>
                                      {money(item.price * item.quantity)}
                                    </span>
                                  </div>
                                ))}
                                <small>
                                  {o.paymentMethod} ·{" "}
                                  {o.paymentDone ? "Paid" : "Payment pending"}
                                </small>
                                {stage === 2 &&
                                  !o.paymentDone &&
                                  o.paymentMethod === "Cash on Delivery" && (
                                    <aside>
                                      Collect {money(o.totalPrice)} first.
                                      Completing marks this order paid.
                                    </aside>
                                  )}
                                <details>
                                  <summary>Customer details</summary>
                                  <a href={"tel:" + o.phoneNumber}>
                                    {o.phoneNumber}
                                  </a>
                                  <div>{o.address}</div>
                                </details>
                              </div>
                              <div className="staff-bottom">
                                <b>{money(o.totalPrice)}</b>
                                {!archive && (
                                  <button
                                    aria-label={actions[stage] + " #" + o.id}
                                    disabled={busy || Boolean(failure)}
                                    onClick={() =>
                                      advance(o, stages[stage + 1])
                                    }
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
              </>
            ))}
          {message && (
            <div className="staff-notice" role="status">
              {message}
              <button
                aria-label="Dismiss update"
                onClick={() => setMessage("")}
              >
                ×
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

Staff.propTypes = { onExit: PropTypes.func.isRequired };
