import { Router } from 'express';
import { DatabaseSync } from 'node:sqlite';
import { getAllDeliveries, getAllIngredients, getAllSuppliers } from '../db/repository';
import { calculateWeightedAverageCost } from '../domain';
import { requireRole } from '../middleware/authenticate';
import { sendError, sendSuccess } from '../utils/respond';
import {
  validateDeliveryBody,
  validateIngredientBody,
  validateSupplierBody,
} from '../validation/operations';

export function createIngredientsRouter(db: DatabaseSync): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    return sendSuccess(res, 200, 'Ingredients retrieved successfully.', getAllIngredients(db, false));
  });

  router.post('/', requireRole('admin', 'manager'), (req, res) => {
    const check = validateIngredientBody(req.body, false);
    if (!check.valid) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'Invalid ingredient data.', check.details);
    }

    const v = check.value;
    const supplier = db.prepare('SELECT id FROM suppliers WHERE id = ?').get(v.supplierId!);
    if (!supplier) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'Supplier does not exist.', [
        { field: 'supplierId', message: `Unknown supplier "${v.supplierId}".` },
      ]);
    }

    const dup = db
      .prepare('SELECT id FROM ingredients WHERE LOWER(name) = LOWER(?)')
      .get(v.name!);
    if (dup) {
      return sendError(res, 409, 'CONFLICT', `Ingredient "${v.name}" already exists.`);
    }

    const id = `ing-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const now = new Date().toISOString();

    db.prepare(
      `INSERT INTO ingredients (id, name, category, quantity, unit, unit_cost, reorder_threshold, supplier_id, active, last_updated)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(id, v.name!, v.category!, v.quantity!, v.unit!, v.unitCost!, v.reorderThreshold!, v.supplierId!, 1, now);

    const created = getAllIngredients(db, true).find((i) => i.id === id)!;
    return sendSuccess(res, 201, 'Ingredient registered successfully.', created);
  });

  router.put('/:id', requireRole('admin', 'manager'), (req, res) => {
    const existing = getAllIngredients(db, true).find((i) => i.id === req.params.id);
    if (!existing) {
      return sendError(res, 404, 'NOT_FOUND', `Ingredient "${req.params.id}" not found.`);
    }

    const check = validateIngredientBody(req.body, true);
    if (!check.valid) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'Invalid ingredient update.', check.details);
    }

    const v = check.value;
    if (v.supplierId) {
      const supplier = db.prepare('SELECT id FROM suppliers WHERE id = ?').get(v.supplierId);
      if (!supplier) {
        return sendError(res, 400, 'VALIDATION_ERROR', 'Supplier does not exist.', [
          { field: 'supplierId', message: `Unknown supplier "${v.supplierId}".` },
        ]);
      }
    }

    const now = new Date().toISOString();
    db.prepare(
      `UPDATE ingredients
       SET name = ?, category = ?, quantity = ?, unit = ?, unit_cost = ?, reorder_threshold = ?, supplier_id = ?, active = ?, last_updated = ?
       WHERE id = ?`
    ).run(
      v.name ?? existing.name,
      v.category ?? existing.category,
      v.quantity ?? existing.quantity,
      v.unit ?? existing.unit,
      v.unitCost ?? existing.unitCost,
      v.reorderThreshold ?? existing.reorderThreshold,
      v.supplierId ?? existing.supplierId,
      (v.active ?? existing.active) ? 1 : 0,
      now,
      existing.id
    );

    const updated = getAllIngredients(db, true).find((i) => i.id === existing.id)!;
    return sendSuccess(res, 200, 'Ingredient updated successfully.', updated);
  });

  router.delete('/:id', requireRole('admin', 'manager'), (req, res) => {
    const existing = db.prepare('SELECT id FROM ingredients WHERE id = ?').get(req.params.id);
    if (!existing) {
      return sendError(res, 404, 'NOT_FOUND', `Ingredient "${req.params.id}" not found.`);
    }
    db.prepare('UPDATE ingredients SET active = 0, last_updated = ? WHERE id = ?').run(
      new Date().toISOString(),
      req.params.id
    );
    return sendSuccess(res, 200, 'Ingredient deactivated successfully.', null);
  });

  return router;
}

export function createSuppliersRouter(db: DatabaseSync): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    return sendSuccess(res, 200, 'Suppliers retrieved successfully.', getAllSuppliers(db));
  });

  router.post('/', requireRole('admin', 'manager'), (req, res) => {
    const check = validateSupplierBody(req.body);
    if (!check.valid) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'Invalid supplier data.', check.details);
    }

    const dup = db
      .prepare('SELECT id FROM suppliers WHERE LOWER(name) = LOWER(?)')
      .get(check.value.name);
    if (dup) {
      return sendError(res, 409, 'CONFLICT', `Supplier "${check.value.name}" already exists.`);
    }

    const id = `sup-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    db.prepare(
      'INSERT INTO suppliers (id, name, contact_person, phone, email, category, lead_time_days) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(
      id,
      check.value.name,
      check.value.contactPerson,
      check.value.phone,
      check.value.email,
      check.value.category,
      check.value.leadTimeDays
    );

    const created = getAllSuppliers(db).find((s) => s.id === id)!;
    return sendSuccess(res, 201, 'Supplier added successfully.', created);
  });

  return router;
}

export function createDeliveriesRouter(db: DatabaseSync): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    return sendSuccess(res, 200, 'Deliveries retrieved successfully.', getAllDeliveries(db));
  });

  router.post('/', requireRole('admin', 'manager'), (req, res) => {
    const check = validateDeliveryBody(req.body);
    if (!check.valid) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'Invalid delivery payload.', check.details);
    }

    const v = check.value;
    const supplier = db.prepare('SELECT id, name FROM suppliers WHERE id = ?').get(v.supplierId) as
      | { id: string; name: string }
      | undefined;
    if (!supplier) {
      return sendError(res, 404, 'NOT_FOUND', `Supplier "${v.supplierId}" not found.`);
    }

    const ing = getAllIngredients(db, true).find((i) => i.id === v.ingredientId);
    if (!ing) {
      return sendError(res, 404, 'NOT_FOUND', `Ingredient "${v.ingredientId}" not found.`);
    }

    const incomingCost = v.unitCost !== undefined ? v.unitCost : ing.unitCost;
    const newWac = calculateWeightedAverageCost(ing.quantity, ing.unitCost, v.quantity, incomingCost);
    const newQty = Math.round((ing.quantity + v.quantity) * 1000) / 1000;
    const totalCost = Math.round(v.quantity * incomingCost * 100) / 100;
    const now = new Date().toISOString();
    const deliveryId = `del-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    db.exec('BEGIN IMMEDIATE');
    try {
      db.prepare('UPDATE ingredients SET quantity = ?, unit_cost = ?, last_updated = ? WHERE id = ?').run(
        newQty,
        newWac,
        now,
        ing.id
      );

      db.prepare(
        `INSERT INTO deliveries (id, date, supplier_id, ingredient_id, quantity, unit, unit_cost, total_cost, invoice_number)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(deliveryId, now, supplier.id, ing.id, v.quantity, ing.unit, incomingCost, totalCost, v.invoiceNumber);

      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }

    const delivery = getAllDeliveries(db).find((d) => d.id === deliveryId)!;
    const updatedIngredient = getAllIngredients(db, true).find((i) => i.id === ing.id)!;
    return sendSuccess(res, 201, 'Stock delivery recorded and weighted average cost updated.', {
      delivery,
      updatedIngredient,
    });
  });

  return router;
}
