const assert = require('node:assert/strict');
const { test } = require('node:test');
const { serve } = require('./helpers/http.cjs');
const { createDatabase } = require('../dist/db/database.js');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

test('SQLite persists data after reopening and enforces relational constraints', (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'macar-persistence-'));
  const file = path.join(directory, 'test.sqlite');
  let db = createDatabase(file);
  t.after(() => {
    db.close();
    for (const suffix of ['', '-wal', '-shm']) fs.rmSync(file + suffix, { force: true });
    fs.rmdirSync(directory);
  });
  db.prepare('INSERT INTO expenses (id, date, category, amount, description) VALUES (?, ?, ?, ?, ?)').run('persisted', '2026-12-14', 'Utilities', 25, 'Persistence check');
  assert.throws(() => db.prepare('UPDATE ingredients SET quantity = -1 WHERE id = ?').run('ing-1'), /CHECK/);
  assert.throws(() => db.prepare('UPDATE ingredients SET supplier_id = ? WHERE id = ?').run('missing-supplier', 'ing-1'), /FOREIGN KEY/);
  db.close();
  db = createDatabase(file);
  assert.equal(db.prepare('SELECT amount FROM expenses WHERE id = ?').get('persisted').amount, 25);
});

test('deleting a sold dish preserves its historical sale lines', async (t) => {
  const request = await serve(t);
  const before = (await request('GET', '/api/v1/sales')).body.data;
  assert.ok(before.some(sale => sale.items.some(item => item.menuItemId === 'menu-1')));
  const deletion = await request('DELETE', '/api/v1/menu-items/menu-1');
  assert.equal(deletion.status, 409);
  assert.deepEqual((await request('GET', '/api/v1/sales')).body.data, before);
  assert.equal((await request('GET', '/api/v1/menu-items/menu-1')).status, 200);
});

test('an unavailable dish cannot create a sale or deduct stock', async (t) => {
  const request = await serve(t);
  request.ctx.db.prepare('UPDATE menu_items SET is_available = 0 WHERE id = ?').run('menu-1');
  const stock = (await request('GET', '/api/v1/ingredients')).body.data;
  const sales = (await request('GET', '/api/v1/sales')).body.data;
  const result = await request('POST', '/api/v1/sales', {
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items: [{ menuItemId: 'menu-1', quantity: 1 }] }),
  });
  assert.equal(result.status, 409);
  assert.deepEqual((await request('GET', '/api/v1/ingredients')).body.data, stock);
  assert.deepEqual((await request('GET', '/api/v1/sales')).body.data, sales);
});

test('shift and expense validators reject impossible dates and nonboolean overlap overrides', async (t) => {
  const request = await serve(t);
  const shift = { employeeId: 'usr-4', role: 'Waiter', date: '2026-10-20', startTime: '12:00', endTime: '18:00' };
  for (const change of [{ date: '2026-99-99' }, { date: '2026-02-30' }, { allowOverlap: 'false' }, { endTime: '10:00' }]) {
    const result = await request('POST', '/api/v1/shifts', {
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...shift, ...change }),
    });
    assert.equal(result.status, 400, JSON.stringify(change));
  }
  const expense = await request('POST', '/api/v1/expenses', {
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ date: '2026-02-30', category: 'Utilities', amount: 10, description: 'Invalid date' }),
  });
  assert.equal(expense.status, 400);
  const override = await request('POST', '/api/v1/shifts', {
    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...shift, allowOverlap: true }),
  });
  assert.equal(override.status, 201);
  assert.equal(override.body.data.shift.hasOverlapWarning, true);
});
