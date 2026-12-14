const assert = require('node:assert/strict');
const { test } = require('node:test');
const { serve } = require('./helpers/http.cjs');
const { verifyPassword, hashPassword } = require('../dist/utils/passwords.js');
const { createDatabase } = require('../dist/db/database.js');

const json = { 'Content-Type': 'application/json' };

function login(request, email, password) {
  return request('POST', '/api/v1/auth/login', {
    headers: { Authorization: '', ...json },
    body: JSON.stringify({ email, password }),
  });
}

test('passwords are stored as salted hashes, never as plain text', () => {
  const db = createDatabase(':memory:');
  const rows = db.prepare('SELECT password FROM users').all();
  assert.equal(rows.length, 5);
  for (const { password } of rows) {
    assert.match(password, /^scrypt\$[0-9a-f]+\$[0-9a-f]+$/);
    assert.ok(!password.includes('macar-'));
  }
  // Same password, different salt.
  assert.notEqual(hashPassword('x'), hashPassword('x'));
  assert.equal(verifyPassword('x', hashPassword('x')), true);
  assert.equal(verifyPassword('y', hashPassword('x')), false);
  assert.equal(verifyPassword('macar-admin', 'macar-admin'), false);
});

test('legacy plain-text passwords and fixed tokens are upgraded on startup', () => {
  const path = require('node:path').join(require('node:os').tmpdir(), `macar-legacy-${process.pid}.sqlite`);
  const { DatabaseSync } = require('node:sqlite');
  const legacy = new DatabaseSync(path);
  legacy.exec(`CREATE TABLE users (id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL, role TEXT NOT NULL, api_token TEXT UNIQUE, student_id TEXT);
    INSERT INTO users VALUES ('usr-1','A','a@macar.az','macar-admin','admin','admin-token',NULL);`);
  legacy.close();

  const db = createDatabase(path);
  const row = db.prepare('SELECT password, api_token FROM users WHERE id = ?').get('usr-1');
  assert.match(row.password, /^scrypt\$/);
  assert.equal(row.api_token, null);
  assert.equal(verifyPassword('macar-admin', row.password), true);
  db.close();
  require('node:fs').rmSync(path, { force: true });
});

test('login issues a fresh random token each time and rejects bad credentials', async (t) => {
  const request = await serve(t);

  const first = await login(request, 'leyla@macar.az', 'macar-staff');
  const second = await login(request, 'leyla@macar.az', 'macar-staff');
  assert.equal(first.status, 200);
  assert.notEqual(first.body.data.token, second.body.data.token);
  assert.ok(first.body.data.token.length > 40);
  assert.ok(first.body.data.expiresAt);
  assert.equal(first.body.data.user.password, undefined);

  assert.equal((await login(request, 'leyla@macar.az', 'wrong')).status, 401);
  assert.equal((await login(request, 'nobody@macar.az', 'macar-staff')).status, 401);
  assert.equal((await login(request, 'LEYLA@macar.az', 'macar-staff')).status, 200);
});

test('the old fixed demo tokens no longer authenticate', async (t) => {
  const request = await serve(t);
  for (const token of ['admin-token', 'user-a-token', 'user-b-token', 'staff-token', 'manager-token']) {
    const res = await request('GET', '/api/v1/auth/me', { headers: { Authorization: `Bearer ${token}` } });
    assert.equal(res.status, 401, token);
  }
});

test('logout ends only that session', async (t) => {
  const request = await serve(t);
  const a = (await login(request, 'bilal@macar.az', 'macar-manager')).body.data.token;
  const b = (await login(request, 'bilal@macar.az', 'macar-manager')).body.data.token;

  const out = await request('POST', '/api/v1/auth/logout', { headers: { Authorization: `Bearer ${a}` } });
  assert.equal(out.status, 200);
  assert.equal((await request('GET', '/api/v1/auth/me', { headers: { Authorization: `Bearer ${a}` } })).status, 401);
  assert.equal((await request('GET', '/api/v1/auth/me', { headers: { Authorization: `Bearer ${b}` } })).status, 200);
});

test('expired sessions are refused by the running API', async (t) => {
  const request = await serve(t);
  const token = (await login(request, 'balint@macar.az', 'macar-admin')).body.data.token;
  request.ctx.db.prepare('UPDATE sessions SET expires_at = ?').run(new Date(Date.now() - 1000).toISOString());

  const res = await request('GET', '/api/v1/auth/me', { headers: { Authorization: `Bearer ${token}` } });
  assert.equal(res.status, 401);
  assert.match(res.body.error.message, /expired/i);
});

test('demo reset keeps signed-in sessions valid', async (t) => {
  const request = await serve(t);
  assert.equal((await request('GET', '/api/v1/auth/me')).status, 200);
  const reset = await request('POST', '/api/v1/bootstrap/reset');
  assert.ok([200, 201, 404].includes(reset.status));
  assert.equal((await request('GET', '/api/v1/auth/me')).status, 200);
});
