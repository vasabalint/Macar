import { createDatabase } from '../db/database';
import { getAllIngredients, getAllMenuItems, getAllSales } from '../db/repository';
import {
  AIService,
  buildOperationalContext,
  OperationalContext,
  validateAIRecommendationsOutput,
  validateAISummaryOutput,
} from '../services/aiService';
import { MonitoringService } from '../services/monitoringService';
import { TelegramService } from '../services/telegramService';

interface BenchmarkCase {
  id: string;
  category: 'Operational Grounding' | 'Rule Rejection' | 'Resilience & Fallback';
  description: string;
  run: () => Promise<{ passed: boolean; latencyMs: number; detail: string }>;
}

async function runBenchmark(): Promise<void> {
  const db = createDatabase(':memory:');
  const telegram = new TelegramService({ disableNetwork: true });
  const monitoring = new MonitoringService(db, telegram, { cooldownMs: 0 });
  const ai = new AIService(db, monitoring);

  const ingredients = getAllIngredients(db, false);
  const menuItems = getAllMenuItems(db, ingredients);
  const sales = getAllSales(db);
  const baseCtx = buildOperationalContext('past 7 days', sales, ingredients, menuItems);

  const cases: BenchmarkCase[] = [
    {
      id: 'TC-01',
      category: 'Operational Grounding',
      description: 'Baseline Baku Bistro dataset: detects 3 low-stock items and >35% food-cost dishes',
      run: async () => {
        const res = await ai.generateOperationalSummary('past 7 days', baseCtx);
        const mentionsRevenue = res.summary.includes('853.50');
        const mentionsLowStock = res.summary.includes('Prime Ribeye Beef') && res.summary.includes('Absheron Saffron');
        const passed = res.validationPassed && mentionsRevenue && mentionsLowStock;
        return { passed, latencyMs: res.latencyMs, detail: `source=${res.source}, revMatch=${mentionsRevenue}` };
      },
    },
    {
      id: 'TC-02',
      category: 'Operational Grounding',
      description: 'Recommendations detect Royal Shah Pilaf (>35% cost) & Zira Salad (highest margin)',
      run: async () => {
        const res = await ai.generateRecommendations(baseCtx);
        const hasShortage = res.recommendations.some((r) => r.type === 'INVENTORY_SHORTAGE');
        const hasCost = res.recommendations.some((r) => r.type === 'COST_REDUCTION' && r.title.includes('Royal Shah Pilaf'));
        const hasMenu = res.recommendations.some((r) => r.type === 'MENU_ENGINEERING' && r.title.includes('Zira Tomato'));
        return { passed: res.validationPassed && hasShortage && hasCost && hasMenu, latencyMs: res.latencyMs, detail: `recs=${res.recommendations.length}` };
      },
    },
    {
      id: 'TC-03',
      category: 'Operational Grounding',
      description: 'Zero-sales period: handles 0.00 AZN revenue without NaN or division errors',
      run: async () => {
        const zeroCtx = buildOperationalContext('today', [], ingredients, menuItems);
        const res = await ai.generateOperationalSummary('today', zeroCtx);
        const passed = res.validationPassed && !res.summary.includes('NaN') && res.summary.includes('0.00 AZN');
        return { passed, latencyMs: res.latencyMs, detail: `fc=${res.metricsSnapshot.foodCostPercent}%` };
      },
    },
    {
      id: 'TC-04',
      category: 'Operational Grounding',
      description: 'Healthy stock & <=35% food cost scenario: switches to optimization recommendations',
      run: async () => {
        const healthyCtx: OperationalContext = {
          period: 'this month',
          totalRevenue: 4200,
          totalFoodCost: 1176,
          foodCostPercent: 28.0,
          grossMarginPercent: 72.0,
          lowStockItems: [],
          highCostDishes: [],
          bestMarginDish: { name: 'Zira Salad', grossMarginPercent: 79.4, sellingPrice: 14.5, estimatedFoodCost: 2.99 },
          topSellingDish: 'Zira Salad',
        };
        const res = await ai.generateRecommendations(healthyCtx);
        const passed = res.validationPassed && res.recommendations.length === 3;
        return { passed, latencyMs: res.latencyMs, detail: `recs=${res.recommendations.length}` };
      },
    },
    {
      id: 'TC-05',
      category: 'Rule Rejection',
      description: 'Rejects summary containing markdown code fences or JSON syntax',
      run: async () => {
        const t0 = performance.now();
        const check = validateAISummaryOutput('```json\n{"summary": "Revenue was 853.50 AZN with 31.5% food cost and strong margins."}\n```');
        return { passed: !check.valid, latencyMs: Math.round(performance.now() - t0), detail: check.reason || '' };
      },
    },
    {
      id: 'TC-06',
      category: 'Rule Rejection',
      description: 'Rejects ungrounded summary missing currency/operational metrics',
      run: async () => {
        const t0 = performance.now();
        const check = validateAISummaryOutput('Everything looks okay today. Keep working hard and stay positive.');
        return { passed: !check.valid, latencyMs: Math.round(performance.now() - t0), detail: check.reason || '' };
      },
    },
    {
      id: 'TC-07',
      category: 'Rule Rejection',
      description: 'Rejects malformed JSON in recommendations payload',
      run: async () => {
        const t0 = performance.now();
        const check = validateAIRecommendationsOutput('[{"id": "rec-1", "title": ');
        return { passed: !check.valid, latencyMs: Math.round(performance.now() - t0), detail: check.reason || '' };
      },
    },
    {
      id: 'TC-08',
      category: 'Rule Rejection',
      description: 'Rejects invalid recommendation enum type ("UNKNOWN_TYPE")',
      run: async () => {
        const t0 = performance.now();
        const payload = JSON.stringify([
          { id: '1', type: 'UNKNOWN_TYPE', priority: 'HIGH', title: 'Valid Title Here', detail: 'Valid detail exceeding twenty characters.', estimatedSavings: '50 AZN' },
          { id: '2', type: 'COST_REDUCTION', priority: 'LOW', title: 'Valid Title Two', detail: 'Another valid detail exceeding twenty characters.', estimatedSavings: '30 AZN' },
        ]);
        const check = validateAIRecommendationsOutput(payload);
        return { passed: !check.valid, latencyMs: Math.round(performance.now() - t0), detail: check.reason || '' };
      },
    },
    {
      id: 'TC-09',
      category: 'Rule Rejection',
      description: 'Rejects recommendations lacking quantified AZN/% savings',
      run: async () => {
        const t0 = performance.now();
        const payload = JSON.stringify([
          { id: '1', type: 'COST_REDUCTION', priority: 'HIGH', title: 'Lower costs soon', detail: 'Negotiate better supplier pricing for ingredients.', estimatedSavings: 'Save money' },
          { id: '2', type: 'MENU_ENGINEERING', priority: 'MEDIUM', title: 'Promote salad dish', detail: 'Promote high-margin appetizer to dinner tables.', estimatedSavings: '100 AZN' },
        ]);
        const check = validateAIRecommendationsOutput(payload);
        return { passed: !check.valid, latencyMs: Math.round(performance.now() - t0), detail: check.reason || '' };
      },
    },
    {
      id: 'TC-10',
      category: 'Resilience & Fallback',
      description: 'Recovers safely when simulated LLM outputs rule-violating markdown in summary',
      run: async () => {
        const badLlmAi = new AIService(db, monitoring, async () => '```json\n{"summary": "Total sales reached 853.50 AZN this week with 31.5% food cost."}\n```');
        const res = await badLlmAi.generateOperationalSummary('past 7 days', baseCtx);
        const passed = res.source === 'heuristic_fallback' && res.validationPassed && Boolean(res.fallbackReason?.includes('OUTPUT_RULE_FAILED'));
        return { passed, latencyMs: res.latencyMs, detail: res.fallbackReason || '' };
      },
    },
    {
      id: 'TC-11',
      category: 'Resilience & Fallback',
      description: 'Recovers safely on simulated upstream HTTP 503 network outage',
      run: async () => {
        const errorLlmAi = new AIService(db, monitoring, async () => {
          throw new Error('GEMINI_HTTP_503');
        });
        const res = await errorLlmAi.generateRecommendations(baseCtx);
        const passed = res.source === 'heuristic_fallback' && res.recommendations.length >= 2 && res.fallbackReason === 'GEMINI_HTTP_503';
        return { passed, latencyMs: res.latencyMs, detail: res.fallbackReason || '' };
      },
    },
    {
      id: 'TC-12',
      category: 'Resilience & Fallback',
      description: 'Accepts valid structured LLM JSON output when rules pass',
      run: async () => {
        const goodPayload = JSON.stringify([
          { id: 'g-1', type: 'INVENTORY_SHORTAGE', priority: 'HIGH', title: 'Reorder Absheron Saffron', detail: 'Absheron Saffron is below 50g safety stock; reorder 100g before weekend dinner.', estimatedSavings: 'Protects 320 AZN sales' },
          { id: 'g-2', type: 'COST_REDUCTION', priority: 'MEDIUM', title: 'Adjust Shah Pilaf Portion', detail: 'Trim lamb shank portion by 20g or adjust retail price +2 AZN to bring cost below 35%.', estimatedSavings: 'Saves 64 AZN / week' },
        ]);
        const goodLlmAi = new AIService(db, monitoring, async () => goodPayload);
        const res = await goodLlmAi.generateRecommendations(baseCtx);
        const passed = res.source === 'gemini' && res.validationPassed && res.recommendations.length === 2;
        return { passed, latencyMs: res.latencyMs, detail: `source=${res.source}` };
      },
    },
  ];

  console.log('====================================================================');
  console.log('Macar AI Feature Evaluation Suite (12 Scenarios - Criterion 3)');
  console.log('====================================================================');

  let passedCount = 0;
  const latencies: number[] = [];

  for (const tc of cases) {
    const result = await tc.run();
    if (result.passed) passedCount += 1;
    latencies.push(result.latencyMs);
    console.log(
      `${result.passed ? 'PASS' : 'FAIL'} | ${tc.id} | ${tc.category.padEnd(21)} | ${String(result.latencyMs).padStart(3)} ms | ${tc.description} (${result.detail})`
    );
  }

  const avgMs = Math.round((latencies.reduce((a, b) => a + b, 0) / latencies.length) * 10) / 10;
  const sorted = [...latencies].sort((a, b) => a - b);
  const p95Ms = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))];
  const accuracy = Math.round((passedCount / cases.length) * 1000) / 10;

  console.log('--------------------------------------------------------------------');
  console.log(`Total Passed: ${passedCount}/${cases.length} (${accuracy}%)`);
  console.log(`Mean Latency: ${avgMs} ms | P95 Latency: ${p95Ms} ms`);
  console.log('====================================================================');

  if (passedCount !== cases.length) {
    process.exitCode = 1;
  }
}

void runBenchmark();
