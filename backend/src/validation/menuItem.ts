import {
  MENU_CATEGORIES,
  MENU_CATEGORY_ALIASES,
  MenuCategory,
  RecipeIngredient,
} from '../types';
import { ErrorDetail } from '../utils/respond';

export interface MenuItemInput {
  name: string;
  category: MenuCategory;
  sellingPrice: number;
  description: string;
  isAvailable: boolean;
  recipe: RecipeIngredient[];
}

export type ValidationResult =
  | { valid: true; value: MenuItemInput }
  | { valid: false; details: ErrorDetail[] };

const ALLOWED_FIELDS = ['name', 'category', 'sellingPrice', 'description', 'isAvailable', 'recipe'];
const VALID_INPUT_CATEGORIES = [
  ...MENU_CATEGORIES,
  'starter',
  'main',
  'dessert',
  'drink',
] as const;
const MIN_NAME_LENGTH = 3;
const MAX_NAME_LENGTH = 100;
const MAX_DESCRIPTION_LENGTH = 1000;

export function normalizeMenuCategory(raw: unknown): MenuCategory | null {
  if (typeof raw !== 'string') return null;
  if ((MENU_CATEGORIES as readonly string[]).includes(raw)) {
    return raw as MenuCategory;
  }
  if (Object.hasOwn(MENU_CATEGORY_ALIASES, raw)) {
    return MENU_CATEGORY_ALIASES[raw];
  }
  return null;
}

export function validateMenuItemBody(body: unknown): ValidationResult {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return {
      valid: false,
      details: [{ field: 'body', message: 'Request body must be a JSON object.' }],
    };
  }

  const record = body as Record<string, unknown>;
  const { name, category, sellingPrice, description, isAvailable, recipe } = record;
  const details: ErrorDetail[] = [];

  for (const field of Object.keys(record)) {
    if (!ALLOWED_FIELDS.includes(field)) {
      details.push({
        field,
        message: 'Unknown field. Only editable menu item fields are allowed.',
      });
    }
  }

  if (typeof name !== 'string') {
    details.push({ field: 'name', message: 'Name is required and must be a string.' });
  } else if (name.trim().length < MIN_NAME_LENGTH || name.trim().length > MAX_NAME_LENGTH) {
    details.push({
      field: 'name',
      message: `Name must contain between ${MIN_NAME_LENGTH} and ${MAX_NAME_LENGTH} characters after trimming.`,
    });
  }

  const normalizedCategory =
    typeof category === 'string' && (VALID_INPUT_CATEGORIES as readonly string[]).includes(category)
      ? normalizeMenuCategory(category)
      : null;

  if (!normalizedCategory) {
    details.push({
      field: 'category',
      message: `Category is required and must be one of: ${VALID_INPUT_CATEGORIES.join(', ')}.`,
    });
  }

  if (typeof sellingPrice !== 'number' || !Number.isFinite(sellingPrice) || sellingPrice < 0) {
    details.push({
      field: 'sellingPrice',
      message: 'Selling price is required and must be a finite number of at least 0.',
    });
  }

  if (Object.hasOwn(record, 'description')) {
    if (typeof description !== 'string') {
      details.push({ field: 'description', message: 'Description must be a string when provided.' });
    } else if (description.trim().length > MAX_DESCRIPTION_LENGTH) {
      details.push({
        field: 'description',
        message: `Description must contain at most ${MAX_DESCRIPTION_LENGTH} characters after trimming.`,
      });
    }
  }

  if (Object.hasOwn(record, 'isAvailable') && typeof isAvailable !== 'boolean') {
    details.push({
      field: 'isAvailable',
      message: 'Availability must be a boolean when provided.',
    });
  }

  const normalizedRecipe: RecipeIngredient[] = [];
  if (Object.hasOwn(record, 'recipe')) {
    if (!Array.isArray(recipe)) {
      details.push({ field: 'recipe', message: 'Recipe must be an array of ingredient entries.' });
    } else {
      const seenIngs = new Set<string>();
      for (let i = 0; i < recipe.length; i++) {
        const entry = recipe[i] as Record<string, unknown> | null;
        if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
          details.push({ field: `recipe[${i}]`, message: 'Each recipe entry must be an object.' });
          continue;
        }
        if (typeof entry.ingredientId !== 'string' || !entry.ingredientId.trim()) {
          details.push({
            field: `recipe[${i}].ingredientId`,
            message: 'ingredientId must be a non-empty string.',
          });
          continue;
        }
        if (seenIngs.has(entry.ingredientId)) {
          details.push({
            field: `recipe[${i}].ingredientId`,
            message: `Duplicate ingredient "${entry.ingredientId}" in recipe.`,
          });
          continue;
        }
        seenIngs.add(entry.ingredientId);
        if (typeof entry.quantity !== 'number' || !Number.isFinite(entry.quantity) || entry.quantity <= 0) {
          details.push({
            field: `recipe[${i}].quantity`,
            message: 'Recipe ingredient quantity must be a finite number greater than 0.',
          });
          continue;
        }
        normalizedRecipe.push({
          ingredientId: entry.ingredientId.trim(),
          quantity: entry.quantity,
          unit: typeof entry.unit === 'string' && entry.unit.trim() ? entry.unit.trim() : 'kg',
        });
      }
    }
  }

  if (details.length > 0) {
    return { valid: false, details };
  }

  return {
    valid: true,
    value: {
      name: (name as string).trim(),
      category: normalizedCategory as MenuCategory,
      sellingPrice: sellingPrice as number,
      description: typeof description === 'string' ? description.trim() : '',
      isAvailable: typeof isAvailable === 'boolean' ? isAvailable : true,
      recipe: normalizedRecipe,
    },
  };
}
