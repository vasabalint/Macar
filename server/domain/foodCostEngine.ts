import { Ingredient, MenuItem, RecipeIngredient } from '../domainTypes';

export interface MenuItemEconomics {
  estimatedFoodCost: number;
  grossMargin: number;
  grossMarginPercent: number;
  foodCostPercent: number;
  isHighCostAlert: boolean;
  costAlertReason?: string;
}

export const DEFAULT_FOOD_COST_THRESHOLD_PERCENT = 35.0;

export function calculateRecipeCost(
  recipe: RecipeIngredient[],
  ingredients: Ingredient[]
): number {
  if (!recipe || recipe.length === 0) return 0;

  const ingredientMap = new Map<string, Ingredient>();
  ingredients.forEach((ing) => ingredientMap.set(ing.id, ing));

  let totalCost = 0;
  for (const item of recipe) {
    const ing = ingredientMap.get(item.ingredientId);
    if (!ing) continue;
    totalCost += (Number(item.quantity) || 0) * (Number(ing.unitCost) || 0);
  }

  return Math.round(totalCost * 100) / 100;
}

export function calculateMenuItemEconomics(
  item: Pick<MenuItem, 'sellingPrice' | 'recipe'>,
  ingredients: Ingredient[],
  thresholdPercent = DEFAULT_FOOD_COST_THRESHOLD_PERCENT
): MenuItemEconomics {
  const sellingPrice = Number(item.sellingPrice) || 0;
  const foodCost = calculateRecipeCost(item.recipe || [], ingredients);
  const grossMargin = Math.round((sellingPrice - foodCost) * 100) / 100;

  let grossMarginPercent = 0;
  let foodCostPercent = 0;

  if (sellingPrice > 0) {
    grossMarginPercent = Math.round(((grossMargin / sellingPrice) * 100) * 10) / 10;
    foodCostPercent = Math.round(((foodCost / sellingPrice) * 100) * 10) / 10;
  }

  const isHighCostAlert = foodCostPercent > thresholdPercent;
  const costAlertReason = isHighCostAlert
    ? `Food cost ratio (${foodCostPercent}%) exceeds target threshold of ${thresholdPercent}%.`
    : undefined;

  return {
    estimatedFoodCost: foodCost,
    grossMargin,
    grossMarginPercent,
    foodCostPercent,
    isHighCostAlert,
    costAlertReason,
  };
}
