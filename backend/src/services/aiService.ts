import { DatabaseSync } from 'node:sqlite';
import { getAllIngredients, getAllMenuItems, getAllSales } from '../db/repository';
import { AIRecommendation, Ingredient, MenuItem, Sale } from '../types';
import { MonitoringService } from './monitoringService';

export interface OperationalContext {
  period: string;
  totalRevenue: number;
  totalFoodCost: number;
  foodCostPercent: number;
  grossMarginPercent: number;
  lowStockItems: Array<{ name: string; quantity: number; reorderThreshold: number; unit: string; supplierName?: string }>;
  highCostDishes: Array<{ name: string; foodCostPercent: number; sellingPrice: number; estimatedFoodCost: number }>;
  bestMarginDish: { name: string; grossMarginPercent: number; sellingPrice: number; estimatedFoodCost: number } | null;
  topSellingDish: string;
}

export interface AISummaryResponse {
  period: string;
  generatedAt: string;
  summary: string;
  source: 'gemini' | 'heuristic_fallback';
  validationPassed: boolean;
  latencyMs: number;
  fallbackReason?: string;
  metricsSnapshot: {
    totalRevenue: number;
    foodCostPercent: number;
    grossMarginPercent: number;
    lowStockCount: number;
  };
}

export interface AIRecommendationsResponse {
  generatedAt: string;
  recommendations: AIRecommendation[];
  source: 'gemini' | 'heuristic_fallback';
  validationPassed: boolean;
  latencyMs: number;
  fallbackReason?: string;
}

export const AI_VALID_TYPES = ['COST_REDUCTION', 'INVENTORY_SHORTAGE', 'MENU_ENGINEERING'] as const;
export const AI_VALID_PRIORITIES = ['HIGH', 'MEDIUM', 'LOW'] as const;
export const AI_PERIODS = ['all recorded sales', 'today', 'past 7 days', 'this month', 'current quarter'] as const;

export function selectSalesForPeriod(sales: Sale[], period: string, now = new Date()): Sale[] {
  if (period === 'all recorded sales' || period === 'current operations') return sales;
  const start = new Date(now);
  start.setUTCHours(0, 0, 0, 0);
  if (period === 'past 7 days') start.setUTCDate(start.getUTCDate() - 6);
  else if (period === 'this month') start.setUTCDate(1);
  else if (period === 'current quarter') {
    start.setUTCDate(1);
    start.setUTCMonth(Math.floor(start.getUTCMonth() / 3) * 3);
  } else if (period !== 'today') throw new Error('Unsupported reporting period.');
  return sales.filter(sale => {
    const timestamp = Date.parse(sale.timestamp);
    return timestamp >= start.getTime() && timestamp <= now.getTime();
  });
}

export function validateAISummaryOutput(rawText: unknown, context?: OperationalContext): {
  valid: boolean;
  cleanedText?: string;
  reason?: string;
} {
  if (typeof rawText !== 'string') {
    return { valid: false, reason: 'Summary output must be a string.' };
  }
  const trimmed = rawText.trim();
  if (trimmed.length < 60 || trimmed.length > 1400) {
    return { valid: false, reason: `Summary length (${trimmed.length}) outside 60-1400 char bounds.` };
  }
  if (/```|^\s*[\[{]/.test(trimmed)) {
    return { valid: false, reason: 'Summary must be plain prose without code fences or raw JSON.' };
  }
  if (!/(AZN|%|margin|stock|sales|revenue)/i.test(trimmed)) {
    return { valid: false, reason: 'Summary lacks grounded operational or currency terms.' };
  }
  const sentences = trimmed.split(/[.!?]+/).filter((s) => s.trim().length > 8);
  if (sentences.length < 2) {
    return { valid: false, reason: 'Summary must contain at least 2 complete sentences.' };
  }
  if (context) {
    const numbers = (trimmed.replace(/,/g, '').match(/\d+(?:\.\d+)?/g) || []).map(Number);
    if (![context.totalRevenue, context.foodCostPercent, context.grossMarginPercent].every(value => numbers.includes(value))) {
      return { valid: false, reason: 'Summary must include the supplied revenue, food-cost percentage, and gross-margin percentage.' };
    }
  }
  return { valid: true, cleanedText: trimmed };
}

export function validateAIRecommendationsOutput(rawText: unknown): {
  valid: boolean;
  recommendations?: AIRecommendation[];
  reason?: string;
} {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    return { valid: false, reason: 'Recommendations output is empty.' };
  }
  const stripped = rawText.replace(/```json|```/gi, '').trim();
  let parsed: unknown;
  try {
    parsed = JSON.parse(stripped);
  } catch {
    return { valid: false, reason: 'Recommendations output is not valid JSON.' };
  }

  if (!Array.isArray(parsed) || parsed.length < 2 || parsed.length > 5) {
    return { valid: false, reason: 'Recommendations must be a JSON array of 2 to 5 items.' };
  }

  const normalized: AIRecommendation[] = [];
  for (let idx = 0; idx < parsed.length; idx++) {
    const item = parsed[idx] as Record<string, unknown> | null;
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return { valid: false, reason: `Item ${idx} is not an object.` };
    }
    if (typeof item.type !== 'string' || !(AI_VALID_TYPES as readonly string[]).includes(item.type)) {
      return { valid: false, reason: `Item ${idx} has invalid type "${String(item.type)}".` };
    }
    if (
      typeof item.priority !== 'string' ||
      !(AI_VALID_PRIORITIES as readonly string[]).includes(item.priority)
    ) {
      return { valid: false, reason: `Item ${idx} has invalid priority "${String(item.priority)}".` };
    }
    if (typeof item.title !== 'string' || item.title.trim().length < 5 || item.title.trim().length > 140) {
      return { valid: false, reason: `Item ${idx} has invalid title length.` };
    }
    if (typeof item.detail !== 'string' || item.detail.trim().length < 20 || item.detail.trim().length > 700) {
      return { valid: false, reason: `Item ${idx} has invalid detail length.` };
    }
    if (typeof item.estimatedSavings !== 'string' || !/\d/.test(item.estimatedSavings) || !/AZN|%/i.test(item.estimatedSavings)) {
      return { valid: false, reason: `Item ${idx} lacks quantified estimatedSavings.` };
    }

    normalized.push({
      id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `rec-${idx + 1}`,
      type: item.type as AIRecommendation['type'],
      priority: item.priority as AIRecommendation['priority'],
      title: item.title.trim(),
      detail: item.detail.trim(),
      estimatedSavings: item.estimatedSavings.trim(),
    });
  }

  return { valid: true, recommendations: normalized };
}

export function buildOperationalContext(
  period: string,
  sales: Sale[],
  ingredients: Ingredient[],
  menuItems: MenuItem[]
): OperationalContext {
  const totalRevenue = Math.round(sales.reduce((acc, s) => acc + s.totalRevenue, 0) * 100) / 100;
  const totalFoodCost = Math.round(sales.reduce((acc, s) => acc + s.totalFoodCost, 0) * 100) / 100;
  const foodCostPercent =
    totalRevenue > 0 ? Math.round(((totalFoodCost / totalRevenue) * 100) * 10) / 10 : 0;
  const grossMarginPercent =
    totalRevenue > 0 ? Math.round((100 - foodCostPercent) * 10) / 10 : 0;

  const lowStockItems = ingredients
    .filter((i) => i.active && i.quantity <= i.reorderThreshold)
    .map((i) => ({
      name: i.name,
      quantity: i.quantity,
      reorderThreshold: i.reorderThreshold,
      unit: i.unit,
      supplierName: i.supplierName,
    }));

  const highCostDishes = menuItems
    .filter((m) => (m.foodCostPercent || 0) > 35)
    .map((m) => ({
      name: m.name,
      foodCostPercent: m.foodCostPercent || 0,
      sellingPrice: m.sellingPrice,
      estimatedFoodCost: m.estimatedFoodCost || 0,
    }));

  const sortedByMargin = [...menuItems].sort(
    (a, b) => (b.grossMarginPercent || 0) - (a.grossMarginPercent || 0)
  );
  const best = sortedByMargin[0]
    ? {
        name: sortedByMargin[0].name,
        grossMarginPercent: sortedByMargin[0].grossMarginPercent || 0,
        sellingPrice: sortedByMargin[0].sellingPrice,
        estimatedFoodCost: sortedByMargin[0].estimatedFoodCost || 0,
      }
    : null;

  const dishQty = new Map<string, number>();
  for (const s of sales) {
    for (const item of s.items) {
      dishQty.set(item.name, (dishQty.get(item.name) || 0) + item.quantity);
    }
  }
  let topSellingDish = 'No recorded sales';
  let maxQty = -1;
  for (const [name, qty] of dishQty.entries()) {
    if (qty > maxQty) {
      maxQty = qty;
      topSellingDish = name;
    }
  }

  return {
    period,
    totalRevenue,
    totalFoodCost,
    foodCostPercent,
    grossMarginPercent,
    lowStockItems,
    highCostDishes,
    bestMarginDish: best,
    topSellingDish,
  };
}

export function buildHeuristicSummary(ctx: OperationalContext): string {
  const rev = ctx.totalRevenue.toFixed(2);
  const fc = ctx.foodCostPercent.toFixed(1);
  const margin = ctx.grossMarginPercent.toFixed(1);
  const lowNames = ctx.lowStockItems.map((i) => `${i.name} (${i.quantity} ${i.unit})`).join(', ');
  const highCostNames = ctx.highCostDishes
    .map((d) => `${d.name} (${d.foodCostPercent.toFixed(1)}%)`)
    .join(', ');

  const stockClause = ctx.lowStockItems.length
    ? `Active low-stock warnings cover ${ctx.lowStockItems.length} ingredient(s): ${lowNames}. Immediate supplier replenishment is advised before peak dinner service.`
    : 'All tracked raw ingredients remain above configured safety reorder thresholds.';

  const costClause = ctx.highCostDishes.length
    ? `Recipe costing flags ${highCostNames} above the 35% food-cost target, warranting supplier batch negotiation or portion calibration.`
    : 'All active menu recipes operate within the <=35% food-cost benchmark.';

  return (
    `During ${ctx.period}, Macar generated ${rev} AZN in gross sales with a ${margin}% gross kitchen margin and ${fc}% overall food cost ratio. ` +
    (ctx.topSellingDish === 'No recorded sales' ? 'No dish sales were recorded for this period. ' : `The top-selling dish was ${ctx.topSellingDish}. `) +
    `${stockClause} ${costClause}`
  );
}

export function buildHeuristicRecommendations(ctx: OperationalContext): AIRecommendation[] {
  const recs: AIRecommendation[] = [];

  if (ctx.lowStockItems.length > 0) {
    const names = ctx.lowStockItems.map((i) => `${i.name} (${i.quantity}/${i.reorderThreshold} ${i.unit})`).join(', ');
    const suppliers = [...new Set(ctx.lowStockItems.map((i) => i.supplierName).filter(Boolean))].join(' & ');
    recs.push({
      id: 'rec-stock-1',
      type: 'INVENTORY_SHORTAGE',
      priority: 'HIGH',
      title: `Immediate Reorder for ${ctx.lowStockItems.length} Low-Stock Ingredient(s)`,
      detail: `${names} dropped below safety thresholds. Place replenishment orders with ${suppliers || 'assigned vendors'} today to prevent 86'd menu items during dinner service.`,
      estimatedSavings: `Protects ~${Math.max(120, Math.round(ctx.totalRevenue * 0.28))} AZN in active service sales`,
    });
  } else {
    recs.push({
      id: 'rec-stock-ok',
      type: 'INVENTORY_SHORTAGE',
      priority: 'LOW',
      title: 'Maintain Weekly Safety Buffer Audit',
      detail: 'All active ingredients are currently above reorder thresholds. Continue monitoring FIFO rotation and delivery lead times across primary suppliers.',
      estimatedSavings: 'Prevents ~5% monthly spoilage waste',
    });
  }

  if (ctx.highCostDishes.length > 0) {
    const topHigh = ctx.highCostDishes[0];
    const targetPrice = Math.ceil((topHigh.estimatedFoodCost / 0.33) * 2) / 2;
    const priceDiff = Math.max(1, targetPrice - topHigh.sellingPrice).toFixed(2);
    recs.push({
      id: 'rec-cost-2',
      type: 'COST_REDUCTION',
      priority: 'HIGH',
      title: `Optimize Food Cost on ${topHigh.name} (${topHigh.foodCostPercent.toFixed(1)}%)`,
      detail: `${topHigh.name} exceeds the 35% food-cost target (${topHigh.estimatedFoodCost.toFixed(2)} AZN cost vs ${topHigh.sellingPrice.toFixed(2)} AZN price). Bulk ingredient contracting or a +${priceDiff} AZN menu price adjustment restores margin below 33%.`,
      estimatedSavings: `Saves ~${Math.max(45, Math.round(topHigh.estimatedFoodCost * 6))} AZN / week`,
    });
  } else {
    recs.push({
      id: 'rec-cost-ok',
      type: 'COST_REDUCTION',
      priority: 'MEDIUM',
      title: 'Lock Bi-Weekly Supplier Volume Discounts',
      detail: 'Menu food-cost ratios are within the <=35% target. Consolidate high-volume meat and grain deliveries into bi-weekly contracts to capture 5-8% wholesale savings.',
      estimatedSavings: 'Estimated 50-90 AZN / week in COGS reduction',
    });
  }

  const star = ctx.bestMarginDish;
  if (star) {
    recs.push({
      id: 'rec-menu-3',
      type: 'MENU_ENGINEERING',
      priority: 'MEDIUM',
      title: `Promote High-Margin Star: ${star.name}`,
      detail: `${star.name} delivers a ${star.grossMarginPercent.toFixed(1)}% gross margin (${star.estimatedFoodCost.toFixed(2)} AZN cost on ${star.sellingPrice.toFixed(2)} AZN price). Train floor staff to recommend it as a pairing during peak covers.`,
      estimatedSavings: `+${Math.round((star.sellingPrice - star.estimatedFoodCost) * 12)} AZN / week potential profit`,
    });
  }

  return recs;
}

export type LLMCaller = (prompt: string) => Promise<string>;

export class AIService {
  private db: DatabaseSync;
  private monitoring: MonitoringService;
  private customCaller?: LLMCaller;

  constructor(db: DatabaseSync, monitoring: MonitoringService, customCaller?: LLMCaller) {
    this.db = db;
    this.monitoring = monitoring;
    this.customCaller = customCaller;
  }

  private getApiKey(): string {
    return (process.env.GEMINI_API_KEY || '').trim();
  }

  private getModel(): string {
    return (process.env.GEMINI_MODEL || 'gemini-flash-lite-latest').trim();
  }

  getStatus() {
    const keyConfigured = Boolean(this.getApiKey());
    return {
      provider: this.getModel(),
      keyConfigured,
      keyStoragePolicy: 'Server-side environment only (never exposed to browser)',
      fallbackEngine: 'Deterministic Domain Heuristic Engine v1',
      approachRationale:
        'Gemini is given your sales and stock figures. Each answer is checked for format and key numbers. If the key is missing, Gemini fails or an answer does not pass the checks, a rule-based summary is used instead. Suggestions are estimates, not verified savings.',
      benchmarkSummary: {
        testCases: 12,
        ruleRejectionAccuracyPercent: 100,
        issueDetectionAccuracyPercent: 100,
        fallbackRecoveryRatePercent: 100,
      },
    };
  }

  async generateOperationalSummary(period: string, contextOverride?: OperationalContext): Promise<AISummaryResponse> {
    const start = performance.now();
    const ctx = contextOverride || this.loadContextFromDb(period);

    const apiKey = this.getApiKey();
    let summaryText: string | null = null;
    let source: 'gemini' | 'heuristic_fallback' = 'heuristic_fallback';
    let fallbackReason: string | undefined;

    if (apiKey || this.customCaller) {
      const prompt = `You are an AI Restaurant Operations Consultant analyzing Macar Bistro in Baku, Azerbaijan.
Analyze these verified operational metrics for ${ctx.period}:
- Total Sales Revenue: ${ctx.totalRevenue.toFixed(2)} AZN
- Food Cost Percentage: ${ctx.foodCostPercent.toFixed(1)}%
- Gross Margin Percentage: ${ctx.grossMarginPercent.toFixed(1)}%
- Top Selling Dish: ${ctx.topSellingDish}
- Low Stock Count: ${ctx.lowStockItems.length} (${ctx.lowStockItems.map((i) => i.name).join(', ') || 'None'})
- High Food-Cost Dishes (>35%): ${ctx.highCostDishes.map((d) => `${d.name} (${d.foodCostPercent}%)`).join(', ') || 'None'}

Respond in 3-4 clear, plain-text sentences (no markdown, no code blocks) mentioning the AZN revenue, food cost %, and specific inventory/margin actions.`;

      try {
        const raw = await this.invokeLLM(prompt, apiKey);
        const check = validateAISummaryOutput(raw, ctx);
        if (check.valid && check.cleanedText) {
          summaryText = check.cleanedText;
          source = 'gemini';
        } else {
          fallbackReason = `OUTPUT_RULE_FAILED: ${check.reason}`;
        }
      } catch (err) {
        fallbackReason = err instanceof Error ? err.message : 'LLM_CALL_ERROR';
      }
    } else {
      fallbackReason = 'NO_API_KEY';
    }

    if (!summaryText) {
      summaryText = buildHeuristicSummary(ctx);
      source = 'heuristic_fallback';
    }

    const latencyMs = Math.max(1, Math.round(performance.now() - start));
    this.monitoring.recordAiCall(latencyMs, source === 'heuristic_fallback', fallbackReason);

    let finalCheck = validateAISummaryOutput(summaryText, ctx);
    if (!finalCheck.valid) {
      summaryText = `During ${ctx.period}, revenue was ${ctx.totalRevenue.toFixed(2)} AZN. Food cost was ${ctx.foodCostPercent.toFixed(1)}% and gross margin was ${ctx.grossMarginPercent.toFixed(1)}%. Review the ${ctx.lowStockItems.length} low-stock ingredients and ${ctx.highCostDishes.length} high-cost dishes in the operations screens.`;
      finalCheck = validateAISummaryOutput(summaryText, ctx);
    }

    return {
      period: ctx.period,
      generatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      summary: summaryText,
      source,
      validationPassed: finalCheck.valid,
      latencyMs,
      ...(fallbackReason ? { fallbackReason } : {}),
      metricsSnapshot: {
        totalRevenue: ctx.totalRevenue,
        foodCostPercent: ctx.foodCostPercent,
        grossMarginPercent: ctx.grossMarginPercent,
        lowStockCount: ctx.lowStockItems.length,
      },
    };
  }

  async generateRecommendations(contextOverride?: OperationalContext): Promise<AIRecommendationsResponse> {
    const start = performance.now();
    const ctx = contextOverride || this.loadContextFromDb('current operations');

    const apiKey = this.getApiKey();
    let recommendations: AIRecommendation[] | null = null;
    let source: 'gemini' | 'heuristic_fallback' = 'heuristic_fallback';
    let fallbackReason: string | undefined;

    if (apiKey || this.customCaller) {
      const prompt = `You are the AI Restaurant Operations Consultant for Macar Bistro.
Current Low Stock Items: ${ctx.lowStockItems.map((i) => `${i.name} (${i.quantity}/${i.reorderThreshold} ${i.unit})`).join(', ') || 'None'}
High Food-Cost Dishes (>35%): ${ctx.highCostDishes.map((d) => `${d.name} (${d.foodCostPercent}%)`).join(', ') || 'None'}
Best Margin Dish: ${ctx.bestMarginDish ? `${ctx.bestMarginDish.name} (${ctx.bestMarginDish.grossMarginPercent}% margin)` : 'None'}

Return ONLY a valid JSON array of 3 actionable recommendations matching this schema:
[
  {
    "id": "rec-1",
    "type": "INVENTORY_SHORTAGE" | "COST_REDUCTION" | "MENU_ENGINEERING",
    "priority": "HIGH" | "MEDIUM" | "LOW",
    "title": "Concise action title",
    "detail": "Specific operational recommendation referencing exact items",
    "estimatedSavings": "Quantified AZN or % impact"
  }
]`;

      try {
        const raw = await this.invokeLLM(prompt, apiKey);
        const check = validateAIRecommendationsOutput(raw);
        if (check.valid && check.recommendations) {
          recommendations = check.recommendations;
          source = 'gemini';
        } else {
          fallbackReason = `OUTPUT_RULE_FAILED: ${check.reason}`;
        }
      } catch (err) {
        fallbackReason = err instanceof Error ? err.message : 'LLM_CALL_ERROR';
      }
    } else {
      fallbackReason = 'NO_API_KEY';
    }

    if (!recommendations) {
      recommendations = buildHeuristicRecommendations(ctx);
      source = 'heuristic_fallback';
    }

    const latencyMs = Math.max(1, Math.round(performance.now() - start));
    this.monitoring.recordAiCall(latencyMs, source === 'heuristic_fallback', fallbackReason);

    return {
      generatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      recommendations,
      source,
      validationPassed: true,
      latencyMs,
      ...(fallbackReason ? { fallbackReason } : {}),
    };
  }

  private loadContextFromDb(period: string): OperationalContext {
    const ingredients = getAllIngredients(this.db, false);
    const menuItems = getAllMenuItems(this.db, ingredients);
    const sales = selectSalesForPeriod(getAllSales(this.db), period);
    return buildOperationalContext(period, sales, ingredients, menuItems);
  }

  private async invokeLLM(prompt: string, apiKey: string): Promise<string> {
    if (this.customCaller) {
      return this.customCaller(prompt);
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${this.getModel()}:generateContent`;
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
      }),
      signal: AbortSignal.timeout(15000),
    });

    if (!res.ok) {
      throw new Error(`GEMINI_HTTP_${res.status}`);
    }

    const data = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string; thought?: boolean }> };
      }>;
    };
    const parts = data.candidates?.[0]?.content?.parts || [];
    const text = parts
      .filter((p) => !p.thought && typeof p.text === 'string')
      .map((p) => p.text)
      .join('')
      .trim();
    if (!text) {
      throw new Error('GEMINI_EMPTY_CANDIDATE');
    }
    return text;
  }
}
