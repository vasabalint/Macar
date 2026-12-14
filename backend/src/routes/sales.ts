import { Router } from 'express';
import { DatabaseSync } from 'node:sqlite';
import { getAllIngredients, getAllMenuItems, getAllSales } from '../db/repository';
import { calculateOrderStockDepletion } from '../domain';
import { MonitoringService } from '../services/monitoringService';
import { sendError, sendSuccess } from '../utils/respond';
import { validateSaleBody } from '../validation/operations';

export function createSalesRouter(db: DatabaseSync, monitoring: MonitoringService): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    return sendSuccess(res, 200, 'Sales history retrieved successfully.', getAllSales(db));
  });

  router.post('/', (req, res) => {
    const check = validateSaleBody(req.body);
    if (!check.valid) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'Invalid POS order payload.', check.details);
    }

    const { items, staffName } = check.value;
    const ingredients = getAllIngredients(db, true);
    const menuItems = getAllMenuItems(db, ingredients);
    const menuMap = new Map(menuItems.map((m) => [m.id, m]));

    for (const entry of items) {
      if (!menuMap.has(entry.menuItemId)) {
        return sendError(res, 404, 'NOT_FOUND', `Menu item "${entry.menuItemId}" does not exist.`);
      }
      if (!menuMap.get(entry.menuItemId)!.isAvailable) {
        return sendError(res, 409, 'CONFLICT', `Menu item "${entry.menuItemId}" is unavailable.`);
      }
    }

    const depletion = calculateOrderStockDepletion(items, menuItems, ingredients);
    if (!depletion.isSuccess) {
      return sendError(
        res,
        409,
        'INSUFFICIENT_STOCK',
        depletion.insufficientStockWarnings.join(' '),
        depletion.insufficientStockWarnings.map((msg) => ({ field: 'items', message: msg }))
      );
    }

    let totalRevenue = 0;
    let totalFoodCost = 0;
    const saleItems = items.map((entry) => {
      const dish = menuMap.get(entry.menuItemId)!;
      const foodCost = dish.estimatedFoodCost || 0;
      totalRevenue += dish.sellingPrice * entry.quantity;
      totalFoodCost += foodCost * entry.quantity;
      return {
        menuItemId: dish.id,
        name: dish.name,
        quantity: entry.quantity,
        unitPrice: dish.sellingPrice,
        foodCost,
      };
    });

    totalRevenue = Math.round(totalRevenue * 100) / 100;
    totalFoodCost = Math.round(totalFoodCost * 100) / 100;
    const grossProfit = Math.round((totalRevenue - totalFoodCost) * 100) / 100;
    const saleId = `sale-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const now = new Date().toISOString();
    const resolvedStaffName = staffName || req.user!.name;

    db.exec('BEGIN IMMEDIATE');
    try {
      const updateIng = db.prepare(
        'UPDATE ingredients SET quantity = ?, last_updated = ? WHERE id = ?'
      );
      for (const d of depletion.deductions) {
        updateIng.run(d.remainingStock, now, d.ingredientId);
      }

      db.prepare(
        `INSERT INTO sales (id, timestamp, staff_id, staff_name, total_revenue, total_food_cost, gross_profit)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      ).run(saleId, now, req.user!.id, resolvedStaffName, totalRevenue, totalFoodCost, grossProfit);

      const insertItem = db.prepare(
        `INSERT INTO sale_items (sale_id, menu_item_id, name, quantity, unit_price, food_cost)
         VALUES (?, ?, ?, ?, ?, ?)`
      );
      for (const si of saleItems) {
        insertItem.run(saleId, si.menuItemId, si.name, si.quantity, si.unitPrice, si.foodCost);
      }

      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    // Check Business metrics (e.g., if a critical ingredient hit 0 stock)
    monitoring.evaluateBusinessMetrics();

    const createdSale = getAllSales(db).find((s) => s.id === saleId)!;
    const stockDeductions = depletion.deductions.map((d) => ({
      ingredientId: d.ingredientId,
      name: d.ingredientName,
      deducted: d.deductAmount,
      remaining: d.remainingStock,
      unit: d.unit,
      isLowStock: d.isLowStock,
      isStockOut: d.isStockOut,
    }));

    return sendSuccess(res, 201, 'Sale recorded and recipe stock depleted atomically.', {
      sale: createdSale,
      stockDeductions,
    });
  });

  return router;
}
