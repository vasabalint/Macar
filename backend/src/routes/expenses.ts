import { Router } from 'express';
import { DatabaseSync } from 'node:sqlite';
import { getAllExpenses } from '../db/repository';
import { requireRole } from '../middleware/authenticate';
import { sendError, sendSuccess } from '../utils/respond';
import { validateExpenseBody } from '../validation/operations';

export function createExpensesRouter(db: DatabaseSync): Router {
  const router = Router();

  router.use(requireRole('admin', 'manager'));

  router.get('/', (_req, res) => {
    return sendSuccess(res, 200, 'Operating expenses retrieved successfully.', getAllExpenses(db));
  });

  router.post('/', (req, res) => {
    const check = validateExpenseBody(req.body);
    if (!check.valid) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'Invalid operating expense payload.', check.details);
    }

    const v = check.value;
    const id = `exp-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    db.prepare('INSERT INTO expenses (id, date, category, amount, description) VALUES (?, ?, ?, ?, ?)').run(
      id,
      v.date,
      v.category,
      v.amount,
      v.description
    );

    const created = getAllExpenses(db).find((e) => e.id === id)!;
    return sendSuccess(res, 201, 'Operating expense recorded successfully.', created);
  });

  return router;
}
