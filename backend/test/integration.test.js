import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { test } from "node:test";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";

test("Orderlytics HTTP API against isolated MongoDB", async (t) => {
  const mongo = await MongoMemoryServer.create();
  let server;
  t.after(async () => {
    if (server) await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
    await mongo.stop();
  });
  const password = randomUUID();
  Object.assign(process.env, {
    MONGO_URI: mongo.getUri(),
    MONGO_DB: "orderlytics_test",
    STAFF_PASSWORD: password,
    TABLES_PER_SLOT: "1",
    RAZORPAY_KEY_ID: "",
    RAZORPAY_KEY_SECRET: "",
  });
  const { default: app } = await import("../app.js");
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const base = "http://127.0.0.1:" + server.address().port + "/api/v1";

  async function request(method, path, expected, body, token) {
    const res = await fetch(base + path, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token && { Authorization: "Bearer " + token }),
      },
      body: JSON.stringify(body),
    });
    const payload = res.status === 204 ? {} : await res.json();
    const allowed = [expected].flat();
    assert.ok(
      allowed.includes(res.status),
      [method, path, res.status, payload.message].join(" "),
    );
    return { ...payload, httpStatus: res.status };
  }

  const { token } = await request("POST", "/staff/login", 200, { password });
  assert.ok(token);
  const dish = {
    title: "Test bowl",
    category: "Bowls",
    price: 199.5,
    image: "/about.png",
  };
  await t.test("staff actions require an active session", async () => {
    await request("POST", "/staff/login", 401, { password: "wrong" });
    for (const path of ["/orders", "/reservations", "/products/manage"])
      await request("GET", path, 401);
    await request("POST", "/products", 401, dish);
  });
  const { product } = await request("POST", "/products", 201, dish, token);
  const id = product._id;
  const order = {
    mode: "Delivery",
    customerName: "Test guest",
    phoneNumber: "9876543210",
    address: "123 Test Avenue",
    requestId: randomUUID(),
    items: [{ id, quantity: 2 }],
    paymentMethod: "Cash on Delivery",
    totalPrice: 399,
  };
  await t.test(
    "catalog prices and availability are authoritative",
    async () => {
      const { products } = await request("GET", "/products", 200);
      assert.deepEqual(
        products.map((p) => p._id),
        [id],
      );
      await request("POST", "/orders", 409, {
        ...order,
        totalPrice: 2,
        items: [{ id, quantity: 2, price: 1 }],
      });
      await request("DELETE", "/products/" + id, 200, undefined, token);
      assert.equal((await request("GET", "/products", 200)).products.length, 0);
      await request("POST", "/orders", 409, order);
      await request("PUT", "/products/" + id, 200, { available: true }, token);
    },
  );

  await t.test(
    "concurrent retries create one order and guest access stays scoped",
    async () => {
      const results = await Promise.all(
        [1, 2].map(() => request("POST", "/orders", [200, 201], order)),
      );
      assert.deepEqual(results.map((r) => r.httpStatus).sort(), [200, 201]);
      const saved = results[0].order;
      assert.equal(saved._id, results[1].order._id);
      assert.equal(saved.items[0].price, dish.price);
      assert.equal(saved.totalPrice, 399);
      assert.equal(saved.status, "New");
      await request("POST", "/orders", 409, {
        ...order,
        customerName: "Changed name",
      });
      const { orders } = await request("GET", "/orders", 200, undefined, token);
      assert.equal(orders.length, 1);
      assert.ok(!("requestId" in orders[0]));
      const mine = (requestId) =>
        request("POST", "/orders/mine", 200, { requestIds: [requestId] });
      assert.equal((await mine(randomUUID())).orders.length, 0);
      const path = "/orders/" + saved._id + "/status";
      await request("PATCH", path, 401, { status: "Preparing" });
      await request("PATCH", path, 409, { status: "Completed" }, token);
      for (const status of ["Preparing", "Ready", "Completed"]) {
        const response = await request("PATCH", path, 200, { status }, token);
        assert.equal(response.order.status, status);
      }
      const history = await mine(order.requestId);
      assert.equal(history.orders[0]._id, saved._id);
      assert.equal(history.orders[0].status, "Completed");
      assert.equal(history.orders[0].paymentDone, true);
    },
  );

  await t.test(
    "concurrent diners cannot book the same final table",
    async () => {
      const date = new Date(Date.now() + 2 * 86400000)
        .toISOString()
        .slice(0, 10);
      const booking = {
        firstName: "Test",
        lastName: "Guest",
        email: "test@example.com",
        date,
        time: "19:30",
        guests: 2,
      };
      const results = await Promise.all(
        ["9876543210", "9876543211"].map((phone) =>
          request("POST", "/reservations", [201, 409], { ...booking, phone }),
        ),
      );
      assert.deepEqual(results.map((r) => r.httpStatus).sort(), [201, 409]);
      const { reservations } = await request(
        "GET",
        "/reservations",
        200,
        undefined,
        token,
      );
      assert.equal(reservations.length, 1);
      assert.equal(
        reservations[0].date,
        new Date(date + "T19:30:00+05:30").toISOString(),
      );
    },
  );
  await t.test("legacy reservations still consume their table", async () => {
    const date = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
    await mongoose.connection
      .collection("reservations")
      .insertOne({ date: new Date(date), time: "18:30" });
    await request("POST", "/reservations", 409, {
      firstName: "Test",
      lastName: "Guest",
      phone: "9876543210",
      email: "guest@example.com",
      date,
      time: "18:30",
      guests: 2,
    });
  });
  await t.test("logout immediately revokes staff access", async () => {
    await request("POST", "/staff/logout", 204, undefined, token);
    await request("GET", "/orders", 401, undefined, token);
  });
});
