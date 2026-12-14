const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createDatabase } = require('../dist/db/database.js');
const { createAuthenticateMiddleware } = require('../dist/middleware/authenticate.js');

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

  for (const header of [
    undefined,
    '',
    ' ',
    'Bearer',
    'Bearer unknown-token',
    'Basic admin-token',
    'Bearer admin-token extra',
    'Bearer admin-token,',
    'Bearer admin-token Bearer user-a-token',
  ]) {
    const result = check(authenticate, header);
    assert.equal(result.status, 401, String(header));
    assert.equal(result.body.success, false);
    assert.equal(result.body.error.code, 'UNAUTHORIZED');
    assert.equal(result.nextCalled, false);
    assert.equal(result.user, undefined);
  }
});

test('accepts valid SQLite tokens and a case-insensitive bearer scheme', () => {
  const db = createDatabase(':memory:');
  const authenticate = createAuthenticateMiddleware(db);

  for (const [header, id, role] of [
    ['Bearer user-a-token', 'usr-3', 'manager'],
    ['Bearer user-b-token', 'usr-2', 'manager'],
    ['Bearer admin-token', 'usr-1', 'admin'],
    ['Bearer staff-token', 'usr-4', 'staff'],
    ['  bEaReR   admin-token  ', 'usr-1', 'admin'],
  ]) {
    const result = check(authenticate, header);
    assert.equal(result.nextCalled, true);
    assert.equal(result.status, undefined);
    assert.equal(result.user.id, id);
    assert.equal(result.user.role, role);
  }
});
