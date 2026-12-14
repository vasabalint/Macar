import test from 'node:test';
import assert from 'node:assert/strict';

import {
  calculateRecipeCost,
  calculateMenuItemEconomics,
  classifyMenuPerformance,
  DEFAULT_FOOD_COST_THRESHOLD_PERCENT
} from '../foodCostEngine.ts';

import {
  calculateWeightedAverageCost,
  calculateOrderStockDepletion,
  checkLowStockAlerts,
  calculateInventoryValuation
} from '../inventoryEngine.ts';

import {
  calculateSalesTotals,
  calculatePnL,
  groupExpensesByCategory
} from '../financialEngine.ts';

import {
  timeStringToMinutes,
  calculateShiftDuration,
  detectShiftOverlap
} from '../schedulingEngine.ts';

import type { Ingredient, MenuItem, RecipeIngredient, Sale, OperatingExpense, Shift } from '../../types/index.ts';

// ==========================================
// Fixtures & Mock Data
// ==========================================

const mockIngredients: Ingredient[] = [
  {
    id: 'ing-beef',
    name: 'Beef Ribeye',
    category: 'Meat',
    quantity: 10.0, // 10 kg
    unit: 'kg',
    unitCost: 28.0, // 28 AZN / kg
    reorderThreshold: 3.0,
    supplierId: 'sup-1',
    active: true
  },
  {
    id: 'ing-butter',
    name: 'Butter',
    category: 'Dairy',
    quantity: 5.0, // 5 kg
    unit: 'kg',
    unitCost: 15.0, // 15 AZN / kg
    reorderThreshold: 1.0,
    supplierId: 'sup-1',
    active: true
  },
  {
    id: 'ing-tomato',
    name: 'Zira Tomato',
    category: 'Produce',
    quantity: 1.5, // 1.5 kg (low stock, threshold 2.0)
    unit: 'kg',
    unitCost: 4.5,
    reorderThreshold: 2.0,
    supplierId: 'sup-2',
    active: true
  },
  {
    id: 'ing-saffron',
    name: 'Saffron',
    category: 'Spices',
    quantity: 0.0, // Critical 0
    unit: 'g',
    unitCost: 8.0,
    reorderThreshold: 5.0,
    supplierId: 'sup-2',
    active: true
  }
];

const mockRecipeSteak: RecipeIngredient[] = [
  { ingredientId: 'ing-beef', quantity: 0.25, unit: 'kg' },   // 250g beef -> 0.25 * 28 = 7.00 AZN
  { ingredientId: 'ing-butter', quantity: 0.02, unit: 'kg' }  // 20g butter -> 0.02 * 15 = 0.30 AZN
  // Total expected cost = 7.30 AZN
];

const mockMenuItems: MenuItem[] = [
  {
    id: 'menu-steak',
    name: 'Ribeye Steak',
    category: 'Main Course',
    sellingPrice: 28.0, // Selling price 28 AZN
    description: 'Prime steak with garlic butter',
    recipe: mockRecipeSteak
  },
  {
    id: 'menu-expensive-dish',
    name: 'Overpriced Salad',
    category: 'Appetizer',
    sellingPrice: 10.0,
    description: 'High food cost recipe',
    recipe: [
      { ingredientId: 'ing-beef', quantity: 0.15, unit: 'kg' } // 0.15 * 28 = 4.20 AZN (42% food cost > 35%)
    ]
  }
];

// ==========================================
// 1. Food Costing & Recipe Engineering Tests
// ==========================================

test('FR-04 & FR-05: calculateRecipeCost calculates accurate sum of ingredients', () => {
  const cost = calculateRecipeCost(mockRecipeSteak, mockIngredients);
  assert.equal(cost, 7.30);
});

test('calculateRecipeCost handles empty recipe gracefully', () => {
  const cost = calculateRecipeCost([], mockIngredients);
  assert.equal(cost, 0);
});

test('FR-05: calculateMenuItemEconomics produces correct margins and flags high food-cost ratios', () => {
  // Normal Dish: Ribeye Steak (Price: 28, Cost: 7.30)
  const steakEcon = calculateMenuItemEconomics(mockMenuItems[0], mockIngredients);
  assert.equal(steakEcon.estimatedFoodCost, 7.30);
  assert.equal(steakEcon.grossMargin, 20.70);
  assert.equal(steakEcon.foodCostPercent, 26.1);
  assert.equal(steakEcon.isHighCostAlert, false);

  // High Food Cost Dish: (Price: 10, Cost: 4.20 => 42.0% > 35%)
  const saladEcon = calculateMenuItemEconomics(mockMenuItems[1], mockIngredients);
  assert.equal(saladEcon.estimatedFoodCost, 4.20);
  assert.equal(saladEcon.foodCostPercent, 42.0);
  assert.equal(saladEcon.isHighCostAlert, true);
  assert.ok(saladEcon.costAlertReason?.includes('exceeds target threshold'));
});

test('FR-11: classifyMenuPerformance categorizes dishes into BCG quadrants', () => {
  // Low cost (25%), High volume (100 vs avg 50) => STAR
  const star = classifyMenuPerformance(25.0, 100, 50);
  assert.equal(star.classification, 'STAR');

  // High cost (40%), High volume (80 vs avg 50) => PLOWHORSE
  const plowhorse = classifyMenuPerformance(40.0, 80, 50);
  assert.equal(plowhorse.classification, 'PLOWHORSE');

  // Low cost (20%), Low volume (15 vs avg 50) => PUZZLE
  const puzzle = classifyMenuPerformance(20.0, 15, 50);
  assert.equal(puzzle.classification, 'PUZZLE');

  // High cost (45%), Low volume (10 vs avg 50) => DOG
  const dog = classifyMenuPerformance(45.0, 10, 50);
  assert.equal(dog.classification, 'DOG');
});

// ==========================================
// 2. Inventory Management & Depletion Tests
// ==========================================

test('FR-03: calculateWeightedAverageCost calculates moving average cost accurately', () => {
  // 10kg at 20 AZN/kg existing (200 AZN value) + 5kg incoming at 26 AZN/kg (130 AZN value)
  // Total 15kg, Total 330 AZN => 22.00 AZN/kg
  const wac = calculateWeightedAverageCost(10, 20.0, 5, 26.0);
  assert.equal(wac, 22.00);
});

test('FR-06: calculateOrderStockDepletion deducts ingredients atomically across ordered items', () => {
  // Order: 2x Ribeye Steak
  // Requires: 2 * 0.25 = 0.50kg Beef, 2 * 0.02 = 0.04kg Butter
  const result = calculateOrderStockDepletion(
    [{ menuItemId: 'menu-steak', quantity: 2 }],
    mockMenuItems,
    mockIngredients
  );

  assert.equal(result.isSuccess, true);
  assert.equal(result.deductions.length, 2);

  const beefDeduction = result.deductions.find(d => d.ingredientId === 'ing-beef');
  assert.ok(beefDeduction);
  assert.equal(beefDeduction.deductAmount, 0.50);
  assert.equal(beefDeduction.remainingStock, 9.50);

  const butterDeduction = result.deductions.find(d => d.ingredientId === 'ing-butter');
  assert.ok(butterDeduction);
  assert.equal(butterDeduction.deductAmount, 0.04);
  assert.equal(butterDeduction.remainingStock, 4.96);
});

test('FR-07: checkLowStockAlerts surfaces depleted and threshold-breaching ingredients', () => {
  const alerts = checkLowStockAlerts(mockIngredients);
  assert.equal(alerts.length, 2); // Saffron (0) and Zira Tomato (1.5 <= 2.0)

  // Saffron should be first because it is CRITICAL_ZERO
  assert.equal(alerts[0].ingredientId, 'ing-saffron');
  assert.equal(alerts[0].severity, 'CRITICAL_ZERO');

  assert.equal(alerts[1].ingredientId, 'ing-tomato');
  assert.equal(alerts[1].severity, 'LOW_STOCK');
});

test('calculateInventoryValuation calculates total pantry capital value', () => {
  // Beef: 10 * 28 = 280
  // Butter: 5 * 15 = 75
  // Tomato: 1.5 * 4.5 = 6.75
  // Saffron: 0 * 8 = 0
  // Total = 361.75
  const val = calculateInventoryValuation(mockIngredients);
  assert.equal(val.totalValueAZN, 361.75);
  assert.equal(val.totalActiveItems, 4);
  assert.equal(val.totalLowStockItems, 2);
});

// ==========================================
// 3. Financial Analytics & P&L Tests
// ==========================================

const mockSales: Sale[] = [
  {
    id: 's-1',
    timestamp: '2026-11-19T14:00:00Z',
    staffName: 'Balint Vasa',
    items: [],
    totalRevenue: 280.0,
    totalFoodCost: 73.0,
    grossProfit: 207.0
  },
  {
    id: 's-2',
    timestamp: '2026-11-19T18:00:00Z',
    staffName: 'Balint Vasa',
    items: [],
    totalRevenue: 120.0,
    totalFoodCost: 35.0,
    grossProfit: 85.0
  }
];

const mockExpenses: OperatingExpense[] = [
  { id: 'e-1', date: '2026-11-19', category: 'Rent', amount: 100.0, description: 'Daily Rent' },
  { id: 'e-2', date: '2026-11-19', category: 'Utilities', amount: 40.0, description: 'Power/Water' },
  { id: 'e-3', date: '2026-11-19', category: 'Staff Wages', amount: 80.0, description: 'Daily Staff' }
];

test('FR-09 & FR-13: calculatePnL generates accurate restaurant Profit and Loss statement', () => {
  // Total Revenue: 280 + 120 = 400 AZN
  // Total COGS: 73 + 35 = 108 AZN
  // Gross Profit: 400 - 108 = 292 AZN (Gross Margin: 73.0%)
  // Operating Expenses: 100 + 40 + 80 = 220 AZN
  // Net Operating Profit: 292 - 220 = 72 AZN (Net Margin: 18.0%)

  const pnl = calculatePnL(mockSales, mockExpenses);

  assert.equal(pnl.grossRevenue, 400.0);
  assert.equal(pnl.costOfGoodsSold, 108.0);
  assert.equal(pnl.grossProfit, 292.0);
  assert.equal(pnl.grossMarginPercent, 73.0);
  assert.equal(pnl.totalOperatingExpenses, 220.0);
  assert.equal(pnl.netOperatingProfit, 72.0);
  assert.equal(pnl.netMarginPercent, 18.0);
  assert.equal(pnl.isProfitable, true);
});

test('groupExpensesByCategory aggregates totals and calculates percentages', () => {
  const breakdown = groupExpensesByCategory(mockExpenses);
  assert.equal(breakdown.length, 3);
  assert.equal(breakdown[0].category, 'Rent');
  assert.equal(breakdown[0].totalAmount, 100.0);
  // Rent % = 100 / 220 = 45.5%
  assert.equal(breakdown[0].percentageOfTotalExpenses, 45.5);
});

// ==========================================
// 4. Employee Scheduling & Conflict Detection Tests
// ==========================================

const mockExistingShifts: Shift[] = [
  {
    id: 'sh-1',
    employeeId: 'emp-1',
    employeeName: 'Basam Ismaeel',
    role: 'Head Chef',
    date: '2026-11-20',
    startTime: '09:00',
    endTime: '17:00',
    status: 'scheduled'
  }
];

test('FR-08: timeStringToMinutes and calculateShiftDuration handle work hours', () => {
  assert.equal(timeStringToMinutes('09:30'), 570);
  assert.equal(timeStringToMinutes('17:00'), 1020);

  const duration = calculateShiftDuration('09:00', '17:30');
  assert.equal(duration.isValid, true);
  assert.equal(duration.durationMinutes, 510);
  assert.equal(duration.durationHours, 8.5);
});

test('FR-12: detectShiftOverlap detects overlapping shifts for same employee on same date', () => {
  // Overlap: 12:00 to 20:00 overlaps with existing 09:00 to 17:00
  const conflict = detectShiftOverlap(
    mockExistingShifts,
    {
      employeeId: 'emp-1',
      employeeName: 'Basam Ismaeel',
      date: '2026-11-20',
      startTime: '12:00',
      endTime: '20:00'
    }
  );

  assert.equal(conflict.hasOverlap, true);
  assert.ok(conflict.conflictReason?.includes('Schedule conflict (FR-12)'));
});

test('FR-12: detectShiftOverlap permits back-to-back non-overlapping shifts', () => {
  // Non-overlap: existing ends at 17:00, new shift starts at 17:00
  const noConflict = detectShiftOverlap(
    mockExistingShifts,
    {
      employeeId: 'emp-1',
      employeeName: 'Basam Ismaeel',
      date: '2026-11-20',
      startTime: '17:00',
      endTime: '23:00'
    }
  );

  assert.equal(noConflict.hasOverlap, false);
});

test('FR-12: detectShiftOverlap permits same time slot for different employees', () => {
  // Different employee: emp-2 (Bilal) on same slot 09:00 to 17:00 -> NO conflict!
  const diffEmp = detectShiftOverlap(
    mockExistingShifts,
    {
      employeeId: 'emp-2',
      employeeName: 'Bilal Hasanov',
      date: '2026-11-20',
      startTime: '09:00',
      endTime: '17:00'
    }
  );

  assert.equal(diffEmp.hasOverlap, false);
});
