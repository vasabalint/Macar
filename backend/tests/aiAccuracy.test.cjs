const assert = require('node:assert/strict');
const { test } = require('node:test');
const { selectSalesForPeriod, validateAISummaryOutput, validateAIRecommendationsOutput, buildOperationalContext, buildHeuristicSummary } = require('../dist/services/aiService.js');

test('reporting periods select the requested UTC dates and exclude future sales', () => {
  const now = new Date('2026-12-14T12:00:00Z');
  const sales = ['2026-09-30', '2026-10-01', '2026-11-30', '2026-12-01', '2026-12-07', '2026-12-08', '2026-12-14', '2026-12-15'].map(timestamp => ({ timestamp: `${timestamp}T10:00:00Z` }));
  assert.equal(selectSalesForPeriod(sales, 'today', now).length, 1);
  assert.equal(selectSalesForPeriod(sales, 'past 7 days', now).length, 2);
  assert.equal(selectSalesForPeriod(sales, 'this month', now).length, 4);
  assert.equal(selectSalesForPeriod(sales, 'current quarter', now).length, 6);
  assert.equal(selectSalesForPeriod(sales, 'all recorded sales', now).length, 8);
  const empty = buildOperationalContext('today', [], [], [{ name: 'Unsold dish' }]);
  assert.match(buildHeuristicSummary(empty), /No dish sales were recorded/);
  assert.doesNotMatch(buildHeuristicSummary(empty), /top-selling dish was/);
});

test('summary validation requires the provided key financial figures', () => {
  const ctx = { totalRevenue: 853.5, foodCostPercent: 31.5, grossMarginPercent: 68.5 };
  assert.equal(validateAISummaryOutput('Revenue reached 999999 AZN during this period. Sales and stock margins remain strong across all restaurant operations.', ctx).valid, false);
  assert.equal(validateAISummaryOutput('Revenue reached 853.50 AZN during this period. Food cost was 31.5% and gross margin was 68.5%, so review low-stock ingredients.', ctx).valid, true);
});

test('recommendation savings require a numeric currency or percentage estimate', () => {
  const payload = estimatedSavings => JSON.stringify([1, 2].map(id => ({ id: String(id), type: 'COST_REDUCTION', priority: 'HIGH', title: 'Review ingredient costs', detail: 'Negotiate supplier pricing for high-volume ingredients.', estimatedSavings })));
  for (const value of ['Improve margin', 'Save AZN', '50']) assert.equal(validateAIRecommendationsOutput(payload(value)).valid, false);
  assert.equal(validateAIRecommendationsOutput(payload('Estimated 50 AZN / week')).valid, true);
});
