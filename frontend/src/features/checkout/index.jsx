import { useState, useEffect } from "react";
import PropTypes from "prop-types";
import { ChevronLeft } from "lucide-react";
import { api } from "../../lib/api";
import { accessKeys, startAttempt, pay } from "./payment";
import "./checkout.css";

const cash = "Cash on Delivery";
const online = import.meta.env.VITE_ENABLE_RAZORPAY === "true";
const phoneProps = {
  type: "tel",
  inputMode: "numeric",
  pattern: "[6-9][0-9]{9}",
  maxLength: 10,
  required: true,
  autoComplete: "tel-national",
  title: "Enter a 10-digit Indian mobile number without +91",
};

export function Checkout({ items, total, onBack, onSuccess }) {
  const [mode, setMode] = useState("Delivery");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [method, setMethod] = useState(cash);
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const payload = {
      customerName: data.get("customerName").trim(),
      phoneNumber: data.get("phoneNumber"),
      address: data.get("address")?.trim() || "",
      mode,
      items: items.map(({ id, qty }) => ({ id, quantity: qty })),
      paymentMethod: method,
      totalPrice: total,
    };
    setBusy(true);
    setError("");
    try {
      const attempt = await startAttempt(payload);
      const body = { ...payload, requestId: attempt.requestId };
      let result = await api("/orders", { method: "POST", body });
      if (result.payment)
        result = await pay(result.payment, body, form.closest("dialog"));
      if (!result.order || (method !== cash && !result.order.paymentDone))
        throw new Error("Payment is pending. Please check My orders.");
      attempt.complete();
      onSuccess(result.order);
    } catch (e) {
      setError(
        e.name === "SecurityError"
          ? "Enable storage to save your order reference."
          : e.message,
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="checkout" aria-busy={busy}>
      <div className="cats">
        {["Delivery", "Pickup"].map((m) => (
          <button
            disabled={busy}
            type="button"
            aria-pressed={mode === m}
            key={m}
            onClick={() => setMode(m)}
          >
            {m}
          </button>
        ))}
      </div>
      <label>
        Name
        <input
          name="customerName"
          minLength={3}
          maxLength={50}
          autoComplete="name"
          required
          disabled={busy}
        />
      </label>
      <label>
        Mobile number
        <input {...phoneProps} name="phoneNumber" disabled={busy} />
      </label>
      {mode === "Delivery" && (
        <label>
          Delivery address
          <input
            name="address"
            autoComplete="street-address"
            minLength={10}
            maxLength={200}
            required
            disabled={busy}
          />
        </label>
      )}
      <label>
        Payment
        <select
          value={method}
          onChange={(e) => setMethod(e.target.value)}
          disabled={busy}
        >
          <option value={cash}>Cash on {mode.toLowerCase()}</option>
          {online && <option value="UPI">UPI via Razorpay</option>}
          {online && <option value="Card">Card via Razorpay</option>}
        </select>
      </label>
      {error && <p role="alert">{error}</p>}
      <button type="submit" className="pill" disabled={busy || !items.length}>
        {busy
          ? "Confirming…"
          : (method === cash ? "Place order" : "Pay now") + " · ₹" + total}
      </button>
      <button type="button" onClick={onBack} disabled={busy}>
        <ChevronLeft />
        Edit cart
      </button>
    </form>
  );
}
Checkout.propTypes = {
  items: PropTypes.array.isRequired,
  total: PropTypes.number.isRequired,
  onSuccess: PropTypes.func.isRequired,
  onBack: PropTypes.func.isRequired,
};

export function Orders() {
  const [orders, show] = useState(null);
  const [error, setError] = useState("");
  const [refresh, reload] = useState(0);
  const [checking, setChecking] = useState(false);
  async function reconcile(order) {
    setChecking(true);
    setError("");
    try {
      // Replay the original idempotent request to reconcile a lost callback.
      // Do not launch another payment from the order history screen.
      const result = await api("/orders", {
        method: "POST",
        body: {
          ...order,
          items: order.items.map(({ id, quantity }) => ({ id, quantity })),
        },
      });
      show((previous) =>
        previous.map((o) => (o._id === order._id ? result.order : o)),
      );
    } catch (e) {
      setError(e.message);
    } finally {
      setChecking(false);
    }
  }
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const requestIds = accessKeys();
        const result = requestIds.length
          ? await api("/orders/mine", { method: "POST", body: { requestIds } })
          : { orders: [] };
        if (active) {
          show(result.orders);
          setError("");
        }
      } catch (e) {
        if (active) setError(e.message);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [refresh]);
  return (
    <>
      <p>Recent orders placed on this browser.</p>
      {error ? (
        <p role="alert">{error}</p>
      ) : !orders ? (
        <p role="status">Checking orders…</p>
      ) : (
        !orders.length && <p>No orders found.</p>
      )}
      {orders?.map((o) => (
        <article className="ticket" key={o._id}>
          <b>
            #{o._id.slice(-6).toUpperCase()} · {o.mode} · ₹{o.totalPrice}
          </b>
          <strong>
            {o.status} ·{" "}
            {o.paymentDone
              ? "Paid"
              : o.paymentMethod === cash
                ? "Cash"
                : "Awaiting payment"}
          </strong>
          <p>{o.items.map((i) => i.quantity + " × " + i.title).join(", ")}</p>
          <small>{new Date(o.createdAt).toLocaleString("en-IN")}</small>
          {online && o.status === "Pending payment" && (
            <button
              className="wide"
              disabled={checking}
              onClick={() => reconcile(o)}
            >
              {checking ? "Checking…" : "Check payment status"}
            </button>
          )}
        </article>
      ))}
      <button className="wide" onClick={() => reload((x) => x + 1)}>
        Refresh orders
      </button>
    </>
  );
}

const today = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Kolkata" }).format(
    new Date(),
  );
export function Booking() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmed, confirm] = useState(null);
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const body = Object.fromEntries(new FormData(event.currentTarget));
    body.guests = Number(body.guests);
    if (Date.parse(body.date + "T" + body.time + ":00+05:30") <= Date.now()) {
      setError("Select a future time in India.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await api("/reservations", { method: "POST", body });
      confirm(body);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  if (confirmed)
    return (
      <div role="status">
        <strong>Reservation confirmed</strong>
        <p>
          {confirmed.date} · {confirmed.time} IST · Party of {confirmed.guests}
        </p>
      </div>
    );
  return (
    <form onSubmit={submit} className="checkout" aria-busy={busy}>
      <label>
        First name
        <input
          name="firstName"
          autoComplete="given-name"
          minLength={3}
          maxLength={30}
          required
        />
      </label>
      <label>
        Last name
        <input
          name="lastName"
          autoComplete="family-name"
          minLength={3}
          maxLength={30}
          required
        />
      </label>
      <label>
        Mobile number
        <input {...phoneProps} name="phone" />
      </label>
      <label>
        Email
        <input type="email" name="email" autoComplete="email" required />
      </label>
      <label>
        Guests
        <select name="guests" defaultValue="2">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </label>
      <label>
        Date
        <input type="date" name="date" min={today()} required />
      </label>
      <label>
        Time (IST)
        <select name="time">
          {["12:30", "13:30", "18:30", "19:30", "20:30"].map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </label>
      {error && <p role="alert">{error}</p>}
      <button className="pill" disabled={busy}>
        {busy ? "Reserving…" : "Reserve table"}
      </button>
    </form>
  );
}
