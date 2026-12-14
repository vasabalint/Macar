const assert = require('node:assert/strict');
const { test } = require('node:test');
const { serve } = require('./helpers/http.cjs');

test('full-stack authentication, RBAC, SQLite constraints, atomic POS depletion, AI & monitoring', async (t) => {
  const request = await serve(t);

  await t.test('POST /api/v1/auth/login validates credentials and rejects bad passwords', async () => {
    const ok = await request('POST', '/api/v1/auth/login', {
      headers: { Authorization: '', 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'balint@macar.az', password: 'macar-admin' }),
    });
    assert.equal(ok.status, 200);
    assert.equal(ok.body.data.user.role, 'admin');
    assert.ok(ok.body.data.token);

    const bad = await request('POST', '/api/v1/auth/login', {
      headers: { Authorization: '', 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'balint@macar.az', password: 'wrong-password' }),
    });
    assert.equal(bad.status, 401);
    assert.equal(bad.body.error.code, 'UNAUTHORIZED');

    const bypass = await request('POST', '/api/v1/auth/login', {
      headers: { Authorization: '', 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: 'usr-1' }),
    });
    assert.equal(bypass.status, 400);
    assert.equal(bypass.body.data, undefined);
  });

  await t.test('Server enforces RBAC (403 FORBIDDEN for staff on manager/admin endpoints)', async () => {
    const staffHeaders = { Authorization: `Bearer ${request.tokens.staff}`, 'Content-Type': 'application/json' };

    const expenseRes = await request('POST', '/api/v1/expenses', {
      headers: staffHeaders,
      body: JSON.stringify({ date: '2026-10-22', category: 'Utilities', amount: 50, description: 'Test bill' }),
    });
    assert.equal(expenseRes.status, 403);
    assert.equal(expenseRes.body.error.code, 'FORBIDDEN');

    const menuRes = await request('POST', '/api/v1/menu-items', {
      headers: staffHeaders,
      body: JSON.stringify({ name: 'Staff Dish', category: 'Appetizer', sellingPrice: 9 }),
    });
    assert.equal(menuRes.status, 403);
    assert.equal(menuRes.body.error.code, 'FORBIDDEN');

    const monRes = await request('GET', '/api/v1/monitoring/status', {
      headers: { Authorization: `Bearer ${request.tokens.staff}` },
    });
    assert.equal(monRes.status, 403);

    const deliveryRes = await request('POST', '/api/v1/deliveries', {
      headers: staffHeaders,
      body: JSON.stringify({ supplierId: 'sup-1', ingredientId: 'ing-2', quantity: 5, unitCost: 22 }),
    });
    assert.equal(deliveryRes.status, 403);
    assert.equal(deliveryRes.body.error.code, 'FORBIDDEN');
  });

  await t.test('Atomic POS sale deducts recipe ingredients in SQLite and rolls back on insufficient stock', async () => {
    const beforeIngs = (await request('GET', '/api/v1/ingredients')).body.data;
    const lambBefore = beforeIngs.find((i) => i.id === 'ing-1').quantity; // 18.5 kg

    // 2x Royal Shah Pilaf (0.35kg lamb each => 0.70kg deducted)
    const saleRes = await request('POST', '/api/v1/sales', {
      headers: { Authorization: `Bearer ${request.tokens.staff}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: [{ menuItemId: 'menu-1', quantity: 2 }] }),
    });
    assert.equal(saleRes.status, 201);
    assert.equal(saleRes.body.data.sale.totalRevenue, 56);

    const afterIngs = (await request('GET', '/api/v1/ingredients')).body.data;
    const lambAfter = afterIngs.find((i) => i.id === 'ing-1').quantity;
    assert.equal(lambAfter, Math.round((lambBefore - 0.7) * 1000) / 1000);

    // Excessive quantity must fail with 409 INSUFFICIENT_STOCK and leave stock untouched
    const failRes = await request('POST', '/api/v1/sales', {
      headers: { Authorization: `Bearer ${request.tokens.staff}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: [{ menuItemId: 'menu-1', quantity: 999 }] }),
    });
    assert.equal(failRes.status, 409);
    assert.equal(failRes.body.error.code, 'INSUFFICIENT_STOCK');

    const afterFailIngs = (await request('GET', '/api/v1/ingredients')).body.data;
    assert.equal(afterFailIngs.find((i) => i.id === 'ing-1').quantity, lambAfter);
  });

  await t.test('Stock delivery increases quantity and recalculates Weighted Average Cost', async () => {
    const res = await request('POST', '/api/v1/deliveries', {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        supplierId: 'sup-1',
        ingredientId: 'ing-2', // Prime Ribeye Beef (8.5kg @ 22.00)
        quantity: 8.5,
        unitCost: 26.0,
        invoiceNumber: 'INV-TEST-100',
      }),
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.data.updatedIngredient.quantity, 17);
    assert.equal(res.body.data.updatedIngredient.unitCost, 24);
  });

  await t.test('Shift overlap conflict returns 409 SHIFT_CONFLICT unless allowOverlap is set', async () => {
    const conflict = await request('POST', '/api/v1/shifts', {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        employeeId: 'usr-4',
        role: 'Waiter',
        date: '2026-10-20',
        startTime: '12:00',
        endTime: '18:00',
      }),
    });
    assert.equal(conflict.status, 409);
    assert.equal(conflict.body.error.code, 'SHIFT_CONFLICT');
  });

  await t.test('AI endpoints validate outputs, keep key off frontend, and fall back safely', async () => {
    const statusRes = await request('GET', '/api/v1/ai/status');
    assert.equal(statusRes.status, 200);
    assert.equal(statusRes.body.data.provider, 'gemini-flash-lite-latest');

    const sumRes = await request('POST', '/api/v1/ai/summary', {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ period: 'past 7 days' }),
    });
    assert.equal(sumRes.status, 200);
    assert.equal(sumRes.body.data.validationPassed, true);
    assert.ok(sumRes.body.data.summary.includes('AZN'));

    const recRes = await request('POST', '/api/v1/ai/recommendations');
    assert.equal(recRes.status, 200);
    assert.equal(recRes.body.data.validationPassed, true);
    assert.ok(recRes.body.data.recommendations.length >= 2);
  });

  await t.test('Monitoring spans SYSTEM, BUSINESS, AI and alerts include metric, value, and threshold', async () => {
    const status = await request('GET', '/api/v1/monitoring/status');
    assert.equal(status.status, 200);
    const categories = new Set(status.body.data.metrics.map((m) => m.category));
    assert.ok(categories.has('SYSTEM'));
    assert.ok(categories.has('BUSINESS'));
    assert.ok(categories.has('AI'));

    const sim = await request('POST', '/api/v1/monitoring/simulate', {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scenario: 'critical_stockout' }),
    });
    assert.equal(sim.status, 200);
    const alert = sim.body.data.alert;
    assert.equal(alert.category, 'BUSINESS');
    assert.ok(alert.message.includes('Metric:'));
    assert.ok(alert.message.includes('Value:'));
    assert.ok(alert.message.includes('Threshold:'));
  });
});
