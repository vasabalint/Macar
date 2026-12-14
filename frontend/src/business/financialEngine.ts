/**
 * Macar Platform - Business Domain Layer
 * Module: Financial Analytics & Profit/Loss Engine
 * 
 * Functional Requirements Satisfied:
 * - FR-09: Show sales, estimated food costs, gross margins, and inventory trends on a dashboard.
 * - FR-13: Record operating expenses and compare them with sales.
 */

import type { Sale, OperatingExpense } from '../types/index.ts';

export interface ProfitAndLossStatement {
  grossRevenue: number;         // Total sales revenue (AZN)
  costOfGoodsSold: number;      // Total recipe ingredient cost (COGS) (AZN)
  grossProfit: number;          // Revenue - COGS (AZN)
  grossMarginPercent: number;   // (Gross Profit / Gross Revenue) * 100
  totalOperatingExpenses: number;// Total overhead costs (AZN)
  netOperatingProfit: number;   // Gross Profit - Total Operating Expenses (AZN)
  netMarginPercent: number;     // (Net Profit / Gross Revenue) * 100
  isProfitable: boolean;
  expenseRatioPercent: number;  // (Expenses / Revenue) * 100
}

export interface ExpenseCategoryBreakdown {
  category: string;
  totalAmount: number;
  percentageOfTotalExpenses: number;
}

/**
 * Calculates aggregate sales metrics across a collection of historical sales.
 */
export function calculateSalesTotals(sales: Sale[]): {
  totalRevenue: number;
  totalFoodCost: number;
  totalGrossProfit: number;
  averageCheckSize: number;
  salesCount: number;
  overallFoodCostPercent: number;
} {
  if (!sales || sales.length === 0) {
    return {
      totalRevenue: 0,
      totalFoodCost: 0,
      totalGrossProfit: 0,
      averageCheckSize: 0,
      salesCount: 0,
      overallFoodCostPercent: 0
    };
  }

  let totalRevenue = 0;
  let totalFoodCost = 0;

  for (const s of sales) {
    totalRevenue += Number(s.totalRevenue) || 0;
    totalFoodCost += Number(s.totalFoodCost) || 0;
  }

  const totalGrossProfit = Math.round((totalRevenue - totalFoodCost) * 100) / 100;
  const averageCheckSize = sales.length > 0 ? Math.round((totalRevenue / sales.length) * 100) / 100 : 0;
  const overallFoodCostPercent = totalRevenue > 0
    ? Math.round(((totalFoodCost / totalRevenue) * 100) * 10) / 10
    : 0;

  return {
    totalRevenue: Math.round(totalRevenue * 100) / 100,
    totalFoodCost: Math.round(totalFoodCost * 100) / 100,
    totalGrossProfit,
    averageCheckSize,
    salesCount: sales.length,
    overallFoodCostPercent
  };
}

/**
 * Computes a formal Restaurant Profit & Loss (P&L) statement.
 * 
 * Formulas:
 * - Gross Profit = Gross Revenue - Cost of Goods Sold (COGS)
 * - Net Operating Profit = Gross Profit - Operating Expenses
 * - Net Margin % = (Net Operating Profit / Gross Revenue) * 100
 */
export function calculatePnL(
  sales: Sale[],
  expenses: OperatingExpense[]
): ProfitAndLossStatement {
  const salesMetrics = calculateSalesTotals(sales);
  const revenue = salesMetrics.totalRevenue;
  const cogs = salesMetrics.totalFoodCost;
  const grossProfit = salesMetrics.totalGrossProfit;

  let totalExpenses = 0;
  for (const exp of expenses) {
    totalExpenses += Number(exp.amount) || 0;
  }
  totalExpenses = Math.round(totalExpenses * 100) / 100;

  const netProfit = Math.round((grossProfit - totalExpenses) * 100) / 100;

  let grossMarginPercent = 0;
  let netMarginPercent = 0;
  let expenseRatioPercent = 0;

  if (revenue > 0) {
    grossMarginPercent = Math.round(((grossProfit / revenue) * 100) * 10) / 10;
    netMarginPercent = Math.round(((netProfit / revenue) * 100) * 10) / 10;
    expenseRatioPercent = Math.round(((totalExpenses / revenue) * 100) * 10) / 10;
  }

  return {
    grossRevenue: revenue,
    costOfGoodsSold: cogs,
    grossProfit,
    grossMarginPercent,
    totalOperatingExpenses: totalExpenses,
    netOperatingProfit: netProfit,
    netMarginPercent,
    isProfitable: netProfit >= 0,
    expenseRatioPercent
  };
}

/**
 * Groups operating expenses by category (Rent, Utilities, Wages, Maintenance, Marketing).
 */
export function groupExpensesByCategory(expenses: OperatingExpense[]): ExpenseCategoryBreakdown[] {
  const categoryTotals = new Map<string, number>();
  let overallExpenses = 0;

  for (const exp of expenses) {
    const amt = Number(exp.amount) || 0;
    const current = categoryTotals.get(exp.category) || 0;
    categoryTotals.set(exp.category, current + amt);
    overallExpenses += amt;
  }

  const breakdown: ExpenseCategoryBreakdown[] = [];
  for (const [category, totalAmount] of categoryTotals.entries()) {
    const roundedAmount = Math.round(totalAmount * 100) / 100;
    const percentage = overallExpenses > 0
      ? Math.round(((roundedAmount / overallExpenses) * 100) * 10) / 10
      : 0;

    breakdown.push({
      category,
      totalAmount: roundedAmount,
      percentageOfTotalExpenses: percentage
    });
  }

  return breakdown.sort((a, b) => b.totalAmount - a.totalAmount);
}
