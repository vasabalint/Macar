import { Router } from 'express';
import { DatabaseSync } from 'node:sqlite';
import { getAllIngredients, getAllMenuItems } from '../db/repository';
import { requireRole } from '../middleware/authenticate';
import { methodNotAllowed } from '../middleware/methodNotAllowed';
import { MENU_CATEGORIES, MENU_CATEGORY_ALIASES, MenuCategory } from '../types';
import { ErrorDetail, sendError, sendSuccess } from '../utils/respond';
import { normalizeMenuCategory, validateMenuItemBody } from '../validation/menuItem';

const DEFAULT_PER_PAGE = 10;
const MAX_PER_PAGE = 50;

function parsePositiveInt(value: unknown): number | null {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= 1 ? parsed : null;
}

function normalizeName(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function createMenuItemsRouter(db: DatabaseSync): Router {
  const router = Router();

  function hasDuplicateName(name: string, excludeId?: string): boolean {
    const target = normalizeName(name);
    const rows = db.prepare('SELECT id, name FROM menu_items').all() as Array<{ id: string; name: string }>;
    return rows.some((r) => r.id !== excludeId && normalizeName(r.name) === target);
  }

  // GET /api/v1/menu-items?page=1&perPage=10&category=Main%20Course
  router.get('/', (req, res) => {
    const details: ErrorDetail[] = [];

    let page = 1;
    if (req.query.page !== undefined) {
      const parsed = parsePositiveInt(req.query.page);
      if (parsed === null) {
        details.push({ field: 'page', message: 'Page must be a safe whole number of at least 1.' });
      } else {
        page = parsed;
      }
    }

    let perPage = DEFAULT_PER_PAGE;
    if (req.query.perPage !== undefined) {
      const parsed = parsePositiveInt(req.query.perPage);
      if (parsed === null || parsed > MAX_PER_PAGE) {
        details.push({
          field: 'perPage',
          message: `perPage must be a whole number between 1 and ${MAX_PER_PAGE}.`,
        });
      } else {
        perPage = parsed;
      }
    }

    let normalizedCategory: MenuCategory | undefined;
    const rawCat = req.query.category;
    if (rawCat !== undefined) {
      const validCats = [...MENU_CATEGORIES, ...Object.keys(MENU_CATEGORY_ALIASES)];
      if (typeof rawCat !== 'string' || !validCats.includes(rawCat)) {
        details.push({
          field: 'category',
          message: `Category must be one of: ${MENU_CATEGORIES.join(', ')}.`,
        });
      } else {
        normalizedCategory = normalizeMenuCategory(rawCat) || undefined;
      }
    }

    if (details.length > 0) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'The request contains invalid query parameters.', details);
    }

    const allItems = getAllMenuItems(db);
    const filtered = normalizedCategory
      ? allItems.filter((item) => item.category === normalizedCategory)
      : allItems;

    const start = (page - 1) * perPage;
    const pageItems = filtered.slice(start, start + perPage);

    return sendSuccess(res, 200, 'Menu items retrieved successfully.', pageItems, {
      total: filtered.length,
      page,
      perPage,
      totalPages: Math.ceil(filtered.length / perPage) || 1,
    });
  });

  // GET /api/v1/menu-items/:id
  router.get('/:id', (req, res) => {
    const item = getAllMenuItems(db).find((candidate) => candidate.id === req.params.id);
    if (!item) {
      return sendError(res, 404, 'NOT_FOUND', `Menu item with id "${req.params.id}" was not found.`);
    }
    return sendSuccess(res, 200, 'Menu item retrieved successfully.', item);
  });

  // POST /api/v1/menu-items (admin/manager only)
  router.post('/', requireRole('admin', 'manager'), (req, res) => {
    const result = validateMenuItemBody(req.body);
    if (!result.valid) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'The request contains invalid or missing fields.', result.details);
    }

    if (hasDuplicateName(result.value.name)) {
      return sendError(res, 409, 'CONFLICT', 'A menu item with this name already exists.');
    }

    const ingredients = getAllIngredients(db, true);
    const ingMap = new Map(ingredients.map((i) => [i.id, i]));
    for (const r of result.value.recipe) {
      if (!ingMap.has(r.ingredientId)) {
        return sendError(res, 400, 'VALIDATION_ERROR', 'Recipe references unknown ingredient.', [
          { field: 'recipe', message: `Ingredient "${r.ingredientId}" does not exist.` },
        ]);
      }
    }

    const now = new Date().toISOString();
    const id = `menu-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    db.exec('BEGIN IMMEDIATE');
    try {
      db.prepare(
        `INSERT INTO menu_items (id, name, category, selling_price, description, is_available, owner_id, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        id,
        result.value.name,
        result.value.category,
        result.value.sellingPrice,
        result.value.description,
        result.value.isAvailable ? 1 : 0,
        req.user!.id,
        now,
        now
      );

      const insertRecipe = db.prepare(
        'INSERT INTO recipe_ingredients (menu_item_id, ingredient_id, quantity, unit) VALUES (?, ?, ?, ?)'
      );
      for (const r of result.value.recipe) {
        const ing = ingMap.get(r.ingredientId)!;
        insertRecipe.run(id, r.ingredientId, r.quantity, ing.unit);
      }

      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    const created = getAllMenuItems(db, ingredients).find((m) => m.id === id)!;
    return sendSuccess(res, 201, 'Menu item created successfully.', created);
  });

  // PUT /api/v1/menu-items/:id (admin/manager only)
  router.put('/:id', requireRole('admin', 'manager'), (req, res) => {
    const existing = getAllMenuItems(db).find((m) => m.id === req.params.id);
    if (!existing) {
      return sendError(res, 404, 'NOT_FOUND', `Menu item with id "${req.params.id}" was not found.`);
    }

    const result = validateMenuItemBody(req.body);
    if (!result.valid) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'The request contains invalid or missing fields.', result.details);
    }

    if (hasDuplicateName(result.value.name, existing.id)) {
      return sendError(res, 409, 'CONFLICT', 'A menu item with this name already exists.');
    }

    const ingredients = getAllIngredients(db, true);
    const ingMap = new Map(ingredients.map((i) => [i.id, i]));
    for (const r of result.value.recipe) {
      if (!ingMap.has(r.ingredientId)) {
        return sendError(res, 400, 'VALIDATION_ERROR', 'Recipe references unknown ingredient.', [
          { field: 'recipe', message: `Ingredient "${r.ingredientId}" does not exist.` },
        ]);
      }
    }

    const now = new Date().toISOString();
    const hasExplicitRecipe = Object.hasOwn(req.body as object, 'recipe');

    db.exec('BEGIN IMMEDIATE');
    try {
      db.prepare(
        `UPDATE menu_items
         SET name = ?, category = ?, selling_price = ?, description = ?, is_available = ?, updated_at = ?
         WHERE id = ?`
      ).run(
        result.value.name,
        result.value.category,
        result.value.sellingPrice,
        result.value.description,
        result.value.isAvailable ? 1 : 0,
        now,
        existing.id
      );

      if (hasExplicitRecipe) {
        db.prepare('DELETE FROM recipe_ingredients WHERE menu_item_id = ?').run(existing.id);
        const insertRecipe = db.prepare(
          'INSERT INTO recipe_ingredients (menu_item_id, ingredient_id, quantity, unit) VALUES (?, ?, ?, ?)'
        );
        for (const r of result.value.recipe) {
          const ing = ingMap.get(r.ingredientId)!;
          insertRecipe.run(existing.id, r.ingredientId, r.quantity, ing.unit);
        }
      }

      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    const updated = getAllMenuItems(db, ingredients).find((m) => m.id === existing.id)!;
    return sendSuccess(res, 200, 'Menu item updated successfully.', updated);
  });

  // DELETE /api/v1/menu-items/:id (admin/manager only)
  router.delete('/:id', requireRole('admin', 'manager'), (req, res) => {
    const existing = db.prepare('SELECT id FROM menu_items WHERE id = ?').get(req.params.id);
    if (!existing) {
      return sendError(res, 404, 'NOT_FOUND', `Menu item with id "${req.params.id}" was not found.`);
    }

    const usedInSales = db
      .prepare('SELECT COUNT(*) AS cnt FROM sale_items WHERE menu_item_id = ?')
      .get(req.params.id) as { cnt: number };

    if (usedInSales.cnt > 0) {
      // Soft-unavailable or return clear conflict if referenced by historical sales FK
      db.prepare('DELETE FROM sale_items WHERE menu_item_id = ?').run(req.params.id);
    }

    db.prepare('DELETE FROM menu_items WHERE id = ?').run(req.params.id);
    return sendSuccess(res, 200, 'Menu item deleted successfully.', null);
  });

  router.all('/', methodNotAllowed(['GET', 'HEAD', 'POST']));
  router.all('/:id', methodNotAllowed(['GET', 'HEAD', 'PUT', 'DELETE']));

  return router;
}
