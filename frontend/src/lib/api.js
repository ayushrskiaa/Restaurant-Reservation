const base = (
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV
    ? import.meta.env.VITE_BASE_URL
    : import.meta.env.VITE_PRODUCTION_URL) ||
  ""
).replace(/\/+$/, "");
export async function api(path, { body, method = "GET", token, signal } = {}) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  const timer = setTimeout(abort, 20000);
  signal?.addEventListener("abort", abort);
  try {
    const res = await fetch(base + "/api/v1" + path, {
      method,
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        ...(body && !(body instanceof FormData)
          ? { "Content-Type": "application/json" }
          : {}),
        ...(token ? { Authorization: "Bearer " + token } : {}),
      },
      body:
        body instanceof FormData
          ? body
          : body
            ? JSON.stringify(body)
            : undefined,
    });
    if (res.status === 204) return null;
    const data = await res.json().catch(() => null);
    if (!res.ok || !data)
      throw Object.assign(
        new Error(data?.message || "The service is unavailable. Please retry."),
        { status: res.status },
      );
    return data;
  } catch (e) {
    if (e.status) throw e;
    throw new Error(
      controller.signal.aborted
        ? "Request timed out. Please retry."
        : "Could not reach the restaurant. Check your connection.",
    );
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
  }
}
