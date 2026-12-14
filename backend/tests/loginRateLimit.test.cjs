const assert = require('node:assert/strict');
const { test } = require('node:test');
const { serve } = require('./helpers/http.cjs');
const { createLoginLimiter } = require('../dist/utils/loginLimiter.js');

const json = { 'Content-Type': 'application/json' };

function login(request, email, password) {
  return request('POST', '/api/v1/auth/login', {
    headers: { Authorization: '', ...json },
    body: JSON.stringify({ email, password }),
  });
}

test('five wrong passwords pause sign-in for that account, even with the right password', async (t) => {
  const request = await serve(t);
  for (let i = 0; i < 5; i += 1) {
    assert.equal((await login(request, 'admin@macar.az', 'wrong')).status, 401);
  }
  const blocked = await login(request, 'admin@macar.az', 'macar-admin');
  assert.equal(blocked.status, 429);
  assert.equal(blocked.body.error.code, 'TOO_MANY_REQUESTS');
  assert.ok(Number(blocked.headers.get('retry-after')) > 0);
});

test('a pause on one account does not block other accounts', async (t) => {
  const request = await serve(t);
  for (let i = 0; i < 5; i += 1) await login(request, 'admin@macar.az', 'wrong');
  assert.equal((await login(request, 'admin@macar.az', 'macar-admin')).status, 429);
  assert.equal((await login(request, 'bilal@macar.az', 'macar-manager')).status, 200);
});

test('a successful sign-in clears earlier failures', async (t) => {
  const request = await serve(t);
  for (let round = 0; round < 3; round += 1) {
    for (let i = 0; i < 4; i += 1) await login(request, 'bilal@macar.az', 'wrong');
    assert.equal((await login(request, 'bilal@macar.az', 'macar-manager')).status, 200);
  }
});

test('the limiter forgets failures after the window passes', () => {
  let clock = 1_000_000;
  const limiter = createLoginLimiter({ maxPerAccount: 3, maxPerAddress: 10, windowMs: 60_000, now: () => clock });
  for (let i = 0; i < 3; i += 1) limiter.recordFailure('1.1.1.1', 'a@x.az');
  assert.ok(limiter.retryAfterSeconds('1.1.1.1', 'a@x.az') > 0);
  assert.equal(limiter.retryAfterSeconds('2.2.2.2', 'a@x.az'), 0);
  clock += 61_000;
  assert.equal(limiter.retryAfterSeconds('1.1.1.1', 'a@x.az'), 0);
});

test('one address trying many accounts is paused by the address limit', () => {
  const limiter = createLoginLimiter({ maxPerAccount: 5, maxPerAddress: 4, windowMs: 60_000 });
  for (let i = 0; i < 4; i += 1) limiter.recordFailure('9.9.9.9', `user${i}@x.az`);
  assert.ok(limiter.retryAfterSeconds('9.9.9.9', 'brand-new@x.az') > 0);
});
