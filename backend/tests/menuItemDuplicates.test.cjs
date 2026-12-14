const assert = require('node:assert/strict');
const { test } = require('node:test');
const { serve } = require('./helpers/http.cjs');

test('duplicate menu item handling through the HTTP API and SQLite', async (t) => {
  const request = await serve(t);

  async function send(method, path, name, token = request.tokens.manager) {
    return request(method, '/api/v1/menu-items' + path, {
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name, category: 'Main Course', sellingPrice: 18 }),
    });
  }

  function expectConflict(response) {
    assert.equal(response.status, 409);
    assert.deepEqual(response.body, {
      success: false,
      error: { code: 'CONFLICT', message: 'A menu item with this name already exists.' },
    });
  }

  await t.test('rejects exact, case, and whitespace duplicates', async () => {
    for (const name of [
      'Royal Shah Pilaf with Chestnuts',
      'ROYAL SHAH PILAF WITH CHESTNUTS',
      '  royal   shah  pilaf  with  chestnuts  ',
    ]) {
      expectConflict(await send('POST', '', name));
    }
  });

  await t.test('rejects renaming an existing dish to another dish name', async () => {
    expectConflict(await send('PUT', '/menu-2', 'Royal Shah Pilaf with Chestnuts'));
  });

  await t.test('allows retaining own name and renaming to an unused name', async () => {
    assert.equal((await send('PUT', '/menu-1', 'ROYAL SHAH PILAF WITH CHESTNUTS')).status, 200);
    assert.equal((await send('PUT', '/menu-1', 'Baku Saffron Pilaf')).status, 200);
    assert.equal((await send('POST', '', 'Royal Shah Pilaf with Chestnuts')).status, 201);
  });

  await t.test('keeps validation and missing-item checks ahead of duplicate checks', async () => {
    assert.equal((await send('POST', '', 'ab')).status, 400);
    assert.equal((await send('PUT', '/menu-999', 'Baku Saffron Pilaf')).status, 404);
  });
});
