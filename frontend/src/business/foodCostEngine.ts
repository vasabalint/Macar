/**
 * Macar Platform - Business Domain Layer
 * Module: Food Costing & Recipe Engineering Engine
 * 
 * Functional Requirements Satisfied:
 * - FR-04: Define menu items and recipes containing ingredient quantities and selling prices.
 * - FR-05: Calculate estimated ingredient cost and gross margin for each menu item.
 * - FR-11: Cost-reduction and menu profitability recommendations.
 */

import type { RecipeIngredient, Ingredient, MenuItem } from '../types/index.ts';

export interface MenuItemEconomics {
  estimatedFoodCost: number;       // in AZN
  grossMargin: number;             // in AZN (sellingPrice - estimatedFoodCost)
  grossMarginPercent: number;      // % of sellingPrice
  foodCostPercent: number;         // % of sellingPrice (target: <= 32-35%)
  isHighCostAlert: boolean;        // true if foodCostPercent > threshold
  costAlertReason?: string;
}

export type MenuEngineeringClass = 'STAR' | 'PLOWHORSE' | 'PUZZLE' | 'DOG';

export interface MenuEngineeringProfile {
  classification: MenuEngineeringClass;
  actionRecommendation: string;
}

/** Default recommended restaurant industry food-cost threshold (35%) */
export const DEFAULT_FOOD_COST_THRESHOLD_PERCENT = 35.0;

/**
 * Computes the raw ingredient cost for a single serving of a recipe.
 * 
 * Formula:
 * FoodCost = SUM(recipeIngredient.quantity * ingredient.unitCost)
 */
export function calculateRecipeCost(
  recipe: RecipeIngredient[],
  ingredients: Ingredient[]
): number {
  if (!recipe || recipe.length === 0) return 0;

  const ingredientMap = new Map<string, Ingredient>();
  ingredients.forEach(ing => ingredientMap.set(ing.id, ing));

  let totalCost = 0;
  for (const item of recipe) {
    const ing = ingredientMap.get(item.ingredientId);
    if (!ing) continue;

    const qty = Number(item.quantity) || 0;
    const unitCost = Number(ing.unitCost) || 0;
    totalCost += qty * unitCost;
  }

  return Math.round(totalCost * 100) / 100;
}

/**
 * Calculates complete economics for a menu item:
 * Food Cost, Gross Profit, Gross Margin %, and Food Cost %.
 */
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
    ? `Food cost ratio (${foodCostPercent}%) exceeds target threshold of ${thresholdPercent}%. Review supplier prices or portion sizes.`
    : undefined;

  return {
    estimatedFoodCost: foodCost,
    grossMargin,
    grossMarginPercent,
    foodCostPercent,
    isHighCostAlert,
    costAlertReason
  };
}

/**
 * Classifies a dish into standard Boston Consulting Group / Menu Engineering quadrants:
 * - STAR: High margin, high sales volume (Protect quality, promote heavily).
 * - PLOWHORSE: Low margin, high sales volume (Increase price or reduce portion cost).
 * - PUZZLE: High margin, low sales volume (Improve marketing, reposition on menu).
 * - DOG: Low margin, low sales volume (Consider removing or redesigning).
 */
export function classifyMenuPerformance(
  foodCostPercent: number,
  salesQuantity: number,
  averageSalesQuantity: number,
  costThreshold = DEFAULT_FOOD_COST_THRESHOLD_PERCENT
): MenuEngineeringProfile {
  const isHighMargin = foodCostPercent <= costThreshold;
  const isHighVolume = salesQuantity >= averageSalesQuantity;

  if (isHighMargin && isHighVolume) {
    return {
      classification: 'STAR',
      actionRecommendation: 'High profit and high popularity. Maintain recipe consistency and feature prominently.'
    };
  }

  if (!isHighMargin && isHighVolume) {
    return {
      classification: 'PLOWHORSE',
      actionRecommendation: 'High volume but low margin. Re-negotiate supplier ingredients or adjust pricing by 5-10%.'
    };
  }

  if (isHighMargin && !isHighVolume) {
    return {
      classification: 'PUZZLE',
      actionRecommendation: 'Excellent profit margin but low order volume. Reposition on menu or train staff to upsell.'
    };
  }

  return {
    classification: 'DOG',
    actionRecommendation: 'Low margin and low volume. Candidate for elimination or replacement with a higher-margin recipe.'
  };
}
