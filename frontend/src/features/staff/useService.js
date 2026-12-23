import { useEffect, useState } from "react";
import { api } from "../../lib/api";

const key = "orderlytics.staff";
export default function useService(bookings, menu) {
  const [token, setToken] = useState(() => sessionStorage.getItem(key));
  const [message, setMessage] = useState("");
  const [failure, setFailure] = useState("");
  const [busy, setBusy] = useState(false);
  const [snapshot, setSnapshot] = useState(null);
  const [revision, setRevision] = useState(0);
  const endpoint = menu
    ? "/products/manage"
    : bookings
      ? "/reservations"
      : "/orders";
  const data = snapshot?.endpoint === endpoint ? snapshot : null;

  function logout(reason = "") {
    sessionStorage.removeItem(key);
    setToken(null);
    setSnapshot(null);
    setFailure("");
    setMessage(reason);
  }

  async function signOut() {
    setBusy(true);
    try {
      await api("/staff/logout", { method: "POST", token });
      logout();
    } catch (error) {
      logout(
        error.status === 401 || error.status === 403
          ? ""
          : "Signed out locally. The server could not confirm session revocation.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function login(e) {
    e.preventDefault();
    const password = new FormData(e.currentTarget).get("password");
    setBusy(true);
    setMessage("");
    try {
      const result = await api("/staff/login", {
        method: "POST",
        body: { password },
      });
      if (!result.token) throw new Error("Sign-in failed. Please try again.");
      sessionStorage.setItem(key, result.token);
      setToken(result.token);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  function refresh() {
    setRevision((r) => r + 1);
  }

  useEffect(() => {
    if (!token || busy) return;
    let cancelled = false;
    let timer;
    async function poll() {
      try {
        const result = await api(endpoint, { token });
        if (cancelled) return;
        setSnapshot({ ...result, endpoint, synced: new Date() });
        setFailure("");
      } catch (error) {
        if (cancelled) return;
        if (error.status === 401 || error.status === 403) {
          logout("Please sign in again.");
          return;
        }
        setFailure(error.message);
      }
      if (!cancelled) timer = setTimeout(poll, 15000);
    }
    poll();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [token, endpoint, revision, busy]);

  async function saveDish(id, body, file) {
    setBusy(true);
    setMessage("");
    try {
      if (file) {
        const form = new FormData();
        form.append("image", file);
        const upload = await api("/products/upload", {
          method: "POST",
          token,
          body: form,
        });
        body = { ...body, image: upload.url, public_id: upload.public_id };
      }
      const { product } = await api(
        id ? "/products/" + encodeURIComponent(id) : "/products",
        {
          method: id ? "PUT" : "POST",
          token,
          body,
        },
      );
      setSnapshot(
        (prev) =>
          prev && {
            ...prev,
            products: id
              ? prev.products.map((p) => (p._id === id ? product : p))
              : [product, ...prev.products],
          },
      );
      setMessage(product.title + (id ? " updated" : " added"));
    } catch (error) {
      if (error.status === 401 || error.status === 403)
        logout("Please sign in again.");
      throw error;
    } finally {
      setBusy(false);
      refresh();
    }
  }

  async function advance(order, status) {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      const result = await api(
        "/orders/" + encodeURIComponent(order._id) + "/status",
        {
          method: "PATCH",
          token,
          body: { status },
        },
      );
      setSnapshot(
        (prev) =>
          prev && {
            ...prev,
            orders: prev.orders.map((o) =>
              o._id === order._id ? result.order : o,
            ),
          },
      );
      setMessage("#" + order.id + " · " + status);
    } catch (error) {
      if (error.status === 401 || error.status === 403)
        logout("Please sign in again.");
      else setMessage("Could not update #" + order.id + ". " + error.message);
    } finally {
      setBusy(false);
      refresh();
    }
  }

  return {
    token,
    data,
    message,
    setMessage,
    busy,
    failure,
    refresh,
    login,
    logout: signOut,
    saveDish,
    advance,
  };
}
