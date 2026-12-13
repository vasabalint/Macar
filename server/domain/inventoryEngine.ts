import { Ingredient, MenuItem } from '../domainTypes';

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
  insufficientStockWarnings: string[];
}

export function calculateWeightedAverageCost(
  existingQuantity: number,
  existingUnitCost: number,
  incomingQuantity: number,
  incomingUnitCost: number
): number {
  const currentQty = Math.max(0, existingQuantity);
  const incQty = Math.max(0, incomingQuantity);

  if (currentQty + incQty <= 0) {
    return Math.round(incomingUnitCost * 100) / 100;
  }

  const totalValue = currentQty * existingUnitCost + incQty * incomingUnitCost;
  const totalQty = currentQty + incQty;
  return Math.round((totalValue / totalQty) * 100) / 100;
}

export function calculateOrderStockDepletion(
  orderItems: OrderItemInput[],
  menuItems: MenuItem[],
  currentIngredients: Ingredient[]
): StockDepletionResult {
  const menuMap = new Map<string, MenuItem>();
  menuItems.forEach((m) => menuMap.set(m.id, m));

  const ingMap = new Map<string, Ingredient>();
  currentIngredients.forEach((ing) => ingMap.set(ing.id, ing));

  const requiredDeductions = new Map<string, number>();

  for (const orderItem of orderItems) {
    const dish = menuMap.get(orderItem.menuItemId);
    if (!dish || !dish.recipe) continue;

    for (const recipeItem of dish.recipe) {
      const needed = (Number(recipeItem.quantity) || 0) * orderItem.quantity;
      requiredDeductions.set(
        recipeItem.ingredientId,
        (requiredDeductions.get(recipeItem.ingredientId) || 0) + needed
      );
    }
  }

  const deductions: IngredientDeduction[] = [];
  const insufficientStockWarnings: string[] = [];

  for (const [ingredientId, deductAmount] of requiredDeductions.entries()) {
    const ing = ingMap.get(ingredientId);
    if (!ing) continue;

    const currentStock = ing.quantity;
    const roundedDeduct = Math.round(deductAmount * 1000) / 1000;
    const remainingStock = Math.round((currentStock - roundedDeduct) * 1000) / 1000;
    const isLowStock = remainingStock <= ing.reorderThreshold;
    const isStockOut = remainingStock <= 0;

    if (remainingStock < 0) {
      insufficientStockWarnings.push(
        `Insufficient stock for "${ing.name}": required ${roundedDeduct} ${ing.unit}, available ${currentStock} ${ing.unit}.`
      );
    }

    deductions.push({
      ingredientId: ing.id,
      ingredientName: ing.name,
      unit: ing.unit,
      unitCost: ing.unitCost,
      currentStock,
      deductAmount: roundedDeduct,
      remainingStock,
      reorderThreshold: ing.reorderThreshold,
      isLowStock,
      isStockOut,
    });
  }

  return {
    isSuccess: insufficientStockWarnings.length === 0,
    deductions,
    insufficientStockWarnings,
  };
}
