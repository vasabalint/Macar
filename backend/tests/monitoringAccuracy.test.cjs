const assert = require('node:assert/strict');
const { test } = require('node:test');
const { serve } = require('./helpers/http.cjs');

test('one handled server failure counts as one 5xx response', async (t) => {
  const request = await serve(t);
  const db = request.ctx.db;
  const baseline = request.ctx.monitoring.getRecent5xxCount();
  // A schema fault forces the real /sales route through the final error handler.
  db.exec('DROP TABLE sale_items');
  const originalError = console.error;
  console.error = () => {};
  t.after(() => { console.error = originalError; });
  const failure = await request('GET', '/api/v1/sales');
  assert.equal(failure.status, 500);
  assert.equal(request.ctx.monitoring.getRecent5xxCount(), baseline + 1);
});

test('fallback rate includes no-key calls without treating missing configuration as an outage', async (t) => {
  const request = await serve(t);
  const monitoring = request.ctx.monitoring;
  assert.equal(monitoring.getAverageLatencyMs(), 0);
  monitoring.recordAiCall(2, true, 'NO_API_KEY');
  const status = monitoring.getStatus();
  assert.equal(status.aiSnapshot.totalCalls, 1);
  assert.equal(status.aiSnapshot.fallbackCalls, 1);
  assert.equal(status.aiSnapshot.fallbackRatePercent, 100);
  assert.equal(status.metrics.find(m => m.category === 'AI').isBreached, false);
});
