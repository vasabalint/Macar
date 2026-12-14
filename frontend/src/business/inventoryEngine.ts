/**
 * Macar Platform - Business Domain Layer
 * Module: Inventory & Stock Depletion Engine
 * 
 * Functional Requirements Satisfied:
 * - FR-02: Manage ingredient records with quantity, unit, unit cost, and reorder threshold.
 * - FR-03: Manage suppliers and record stock deliveries that increase inventory quantities.
 * - FR-06: Record sales and deduct corresponding recipe ingredients from inventory in one transaction.
 * - FR-07: Display low-stock warnings when quantities fall below reorder thresholds.
 */

import type { Ingredient, MenuItem, RecipeIngredient } from '../types/index.ts';

export interface OrderItemInput {
  menuItemId: string;
  quantity: number;
}

export interface IngredientDeduction {
  ingredientId: string;
  ingredientName: string;
  unit: string;
  unitCost: number;
  currentStock: number;
  deductAmount: number;
  remainingStock: number;
  reorderThreshold: number;
  isLowStock: boolean;
  isStockOut: boolean;
}

export interface StockDepletionResult {
  isSuccess: boolean;
  deductions: IngredientDeduction[];
  updatedIngredients: Ingredient[];
  insufficientStockWarnings: string[];
}

export interface LowStockAlert {
  ingredientId: string;
  ingredientName: string;
  currentStock: number;
  reorderThreshold: number;
  unit: string;
  deficit: number;
  severity: 'CRITICAL_ZERO' | 'LOW_STOCK';
}

/**
 * Calculates new Moving Weighted Average Cost (WAC) after incoming supplier delivery.
 * 
 * Formula:
 * NewUnitCost = ((ExistingQty * ExistingCost) + (IncomingQty * IncomingCost)) / (ExistingQty + IncomingQty)
 */
export function calculateWeightedAverageCost(
  existingQuantity: number,
  existingUnitCost: number,
  incomingQuantity: number,
  incomingUnitCost: number
): number {
  const currentQty = Math.max(0, existingQuantity);
  const incQty = Math.max(0, incomingQuantity);

  if (currentQty + incQty <= 0) {
    return incomingUnitCost;
  }

  const totalValue = (currentQty * existingUnitCost) + (incQty * incomingUnitCost);
  const totalQty = currentQty + incQty;

  return Math.round((totalValue / totalQty) * 100) / 100;
}

/**
 * Atomically computes required inventory depletions for a batch of sold menu items.
 * Enforces transaction safety by validating stock before committing changes.
 */
export function calculateOrderStockDepletion(
  orderItems: OrderItemInput[],
  menuItems: MenuItem[],
  currentIngredients: Ingredient[]
): StockDepletionResult {
  const menuMap = new Map<string, MenuItem>();
  menuItems.forEach(m => menuMap.set(m.id, m));

  // Clone ingredients map for isolated calculation
  const workingIngredients = new Map<string, Ingredient>();
  currentIngredients.forEach(ing => workingIngredients.set(ing.id, { ...ing }));

  // Aggregate total required deduction per ingredient across all ordered dishes
  const requiredDeductions = new Map<string, number>();

  for (const orderItem of orderItems) {
    const dish = menuMap.get(orderItem.menuItemId);
    if (!dish || !dish.recipe) continue;

    for (const recipeItem of dish.recipe) {
      const needed = (Number(recipeItem.quantity) || 0) * orderItem.quantity;
      const currentNeeded = requiredDeductions.get(recipeItem.ingredientId) || 0;
      requiredDeductions.set(recipeItem.ingredientId, currentNeeded + needed);
    }
  }

  const deductions: IngredientDeduction[] = [];
  const insufficientStockWarnings: string[] = [];

  for (const [ingredientId, deductAmount] of requiredDeductions.entries()) {
    const ing = workingIngredients.get(ingredientId);
    if (!ing) continue;

    const currentStock = ing.quantity;
    const remainingStock = Math.round((currentStock - deductAmount) * 1000) / 1000;
    const isLowStock = remainingStock <= ing.reorderThreshold;
    const isStockOut = remainingStock <= 0;

    if (remainingStock < 0) {
      insufficientStockWarnings.push(
        `Insufficient stock for "${ing.name}": required ${deductAmount}${ing.unit}, but only ${currentStock}${ing.unit} available.`
      );
    }

    // Update in-memory cloned stock
    ing.quantity = remainingStock;
    ing.lastUpdated = new Date().toISOString();

    deductions.push({
      ingredientId: ing.id,
      ingredientName: ing.name,
      unit: ing.unit,
      unitCost: ing.unitCost,
      currentStock,
      deductAmount,
      remainingStock,
      reorderThreshold: ing.reorderThreshold,
      isLowStock,
      isStockOut
    });
  }

  return {
    isSuccess: insufficientStockWarnings.length === 0,
    deductions,
    updatedIngredients: Array.from(workingIngredients.values()),
    insufficientStockWarnings
  };
}

/**
 * Scans all inventory items and extracts those below minimum reorder thresholds.
 */
export function checkLowStockAlerts(ingredients: Ingredient[]): LowStockAlert[] {
  const alerts: LowStockAlert[] = [];

  for (const ing of ingredients) {
    if (!ing.active) continue;

    if (ing.quantity <= ing.reorderThreshold) {
      alerts.push({
        ingredientId: ing.id,
        ingredientName: ing.name,
        currentStock: ing.quantity,
        reorderThreshold: ing.reorderThreshold,
        unit: ing.unit,
        deficit: Math.max(0, ing.reorderThreshold - ing.quantity),
        severity: ing.quantity <= 0 ? 'CRITICAL_ZERO' : 'LOW_STOCK'
      });
    }
  }

  // Sort: Critical zero items first, then highest deficit
  return alerts.sort((a, b) => {
    if (a.severity === 'CRITICAL_ZERO' && b.severity !== 'CRITICAL_ZERO') return -1;
    if (b.severity === 'CRITICAL_ZERO' && a.severity !== 'CRITICAL_ZERO') return 1;
    return b.deficit - a.deficit;
  });
}

/**
 * Computes total inventory valuation (Total Asset Value = SUM(quantity * unitCost)).
 */
export function calculateInventoryValuation(ingredients: Ingredient[]): {
  totalValueAZN: number;
  totalActiveItems: number;
  totalLowStockItems: number;
} {
  let totalValue = 0;
  let totalActive = 0;
  let totalLowStock = 0;

  for (const ing of ingredients) {
    if (!ing.active) continue;
    totalActive++;
    totalValue += (ing.quantity * ing.unitCost);
    if (ing.quantity <= ing.reorderThreshold) {
      totalLowStock++;
    }
  }

  return {
    totalValueAZN: Math.round(totalValue * 100) / 100,
    totalActiveItems: totalActive,
    totalLowStockItems: totalLowStock
  };
}
