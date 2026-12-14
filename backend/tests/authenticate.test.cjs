const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createDatabase } = require('../dist/db/database.js');
const { createAuthenticateMiddleware } = require('../dist/middleware/authenticate.js');
const { createSession } = require('../dist/services/sessions.js');

function check(authenticate, header) {
  const req = { headers: { authorization: header } };
  const result = { nextCalled: false };
  const res = {
    status(status) {
      result.status = status;
      return this;
    },
    json(body) {
      result.body = body;
      return this;
    },
  };
  authenticate(req, res, () => {
    result.nextCalled = true;
  });
  return { ...result, user: req.user };
}

test('rejects missing, invalid and malformed bearer credentials', () => {
  const db = createDatabase(':memory:');
  const authenticate = createAuthenticateMiddleware(db);
  const { token } = createSession(db, 'usr-1');

  for (const header of [
    undefined,
    '',
    ' ',
    'Bearer',
    'Bearer unknown-token',
    `Basic ${token}`,
    `Bearer ${token} extra`,
    `Bearer ${token},`,
    `Bearer ${token} Bearer ${token}`,
    // The old fixed demo tokens and the manager alias no longer exist.
    'Bearer admin-token',
    'Bearer user-a-token',
    'Bearer manager-token',
  ]) {
    const result = check(authenticate, header);
    assert.equal(result.status, 401, String(header));
    assert.equal(result.body.success, false);
    assert.equal(result.body.error.code, 'UNAUTHORIZED');
    assert.equal(result.nextCalled, false);
    assert.equal(result.user, undefined);
  }
});

test('accepts valid session tokens and a case-insensitive bearer scheme', () => {
  const db = createDatabase(':memory:');
  const authenticate = createAuthenticateMiddleware(db);

  for (const [userId, role, style] of [
    ['usr-3', 'manager', (t) => `Bearer ${t}`],
    ['usr-2', 'manager', (t) => `Bearer ${t}`],
    ['usr-1', 'admin', (t) => `Bearer ${t}`],
    ['usr-4', 'staff', (t) => `Bearer ${t}`],
    ['usr-1', 'admin', (t) => `  bEaReR   ${t}  `],
  ]) {
    const { token } = createSession(db, userId);
    const result = check(authenticate, style(token));
    assert.equal(result.nextCalled, true);
    assert.equal(result.status, undefined);
    assert.equal(result.user.id, userId);
    assert.equal(result.user.role, role);
  }
});

test('rejects an expired session with a clear message', () => {
  const db = createDatabase(':memory:');
  const authenticate = createAuthenticateMiddleware(db);
  const hourAgo = Date.now() - 60 * 60 * 1000;
  const { token } = createSession(db, 'usr-1', hourAgo, 30 * 60 * 1000);

  const result = check(authenticate, `Bearer ${token}`);
  assert.equal(result.status, 401);
  assert.equal(result.nextCalled, false);
  assert.match(result.body.error.message, /expired/i);
});
