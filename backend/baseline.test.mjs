// Run in its own Node test process. Never load a real connection URI.
import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import mongoose from 'mongoose';
import Product from './models/product.js';
import { Reservation } from './models/reservation.js';
import { Orders } from './models/orderDine.js';
import { OrderHistory } from './models/orderHistory.js';

test('v1 API baseline with isolated model storage', async t => {
  process.env.MONGO_URI = 'mongodb://127.0.0.1:1/disabled';
  t.mock.method(mongoose, 'connect', async () => mongoose);
  const menu = [{ title: 'Masala toast', price: 140 }];
  t.mock.method(Product, 'find', () => ({ sort: () => menu }));
  const history = [];
  t.mock.method(OrderHistory, 'find', () => ({ sort: () => history }));
  for (const Model of [Reservation, Orders, OrderHistory]) {
    t.mock.method(Model, 'create', async data => {
      const document = new Model(data);
      await document.validate();
      if (Model === OrderHistory) history.push(document);
      return document;
    });
  }

  const { default: app } = await import('./app.js');
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  const request = async (path, status, payload) => {
    const res = await fetch('http://127.0.0.1:' + server.address().port + path, {
      method: payload ? 'POST' : 'GET',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(4000)
    });
    const body = await res.json();
    assert.equal(res.status, status, JSON.stringify(body));
    assert.equal(body.success, status < 400);
    return body;
  };
  await t.test('health and menu', async () => {
    await request('/', 200);
    assert.deepEqual((await request('/api/v1/products', 200)).products, menu);
  });
  const phone = '9000000001';
  await t.test('rejects empty order and invalid booking', async () => {
    await request('/api/v1/Orders', 400, { items: [] });
    await request('/api/v1/reservation', 400, { guests: 0 });
    assert.equal(history.length, 0);
  });
  await t.test('books a table', async () => {
    const date = new Date(Date.now() + 172800000).toISOString().slice(0, 10);
    const body = await request('/api/v1/reservation', 201, {
      firstName: 'Demo', lastName: 'Guest', email: 'demo@example.com',
      phone, date, time: '19:30', guests: 2
    });
    assert.equal(body.reservation.date, date);
  });
  await t.test('cash order reaches the staff queue', async () => {
    // Legacy validator and schema use different names. Supply both until unified.
    await request('/api/v1/Orders', 201, {
      customerName: 'Demo Guest', phoneNumber: phone, phone, address: 'Test address 123',
      paymentMethod: 'Cash on Delivery', totalPrice: 140,
      items: [{ ...menu[0], id: 'toast', productId: 'toast', quantity: 1 }]
    });
    const { orders } = await request('/api/v1/orderHistory/all', 200);
    assert.equal(orders.length, 1);
    assert.equal(orders[0].status, 'Processing');
    assert.equal(orders[0].totalPrice, 140);
  });
});
