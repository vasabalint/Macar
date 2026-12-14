import { Router } from 'express';
import { DatabaseSync } from 'node:sqlite';
import { getAllShifts } from '../db/repository';
import { detectShiftOverlap } from '../domain';
import { requireRole } from '../middleware/authenticate';
import { sendError, sendSuccess } from '../utils/respond';
import { validateShiftBody } from '../validation/operations';

export function createShiftsRouter(db: DatabaseSync): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    return sendSuccess(res, 200, 'Shifts retrieved successfully.', getAllShifts(db));
  });

  router.post('/', requireRole('admin', 'manager'), (req, res) => {
    const check = validateShiftBody(req.body);
    if (!check.valid) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'Invalid shift payload.', check.details);
    }

    const v = check.value;
    const emp = db.prepare('SELECT id, name FROM users WHERE id = ?').get(v.employeeId) as
      | { id: string; name: string }
      | undefined;

    if (!emp) {
      return sendError(res, 404, 'NOT_FOUND', `Employee "${v.employeeId}" not found.`);
    }

    const existingShifts = getAllShifts(db);
    const overlap = detectShiftOverlap(existingShifts, {
      employeeId: emp.id,
      employeeName: emp.name,
      date: v.date,
      startTime: v.startTime,
      endTime: v.endTime,
    });

    if (overlap.hasOverlap && !v.allowOverlap) {
      return sendError(
        res,
        409,
        'SHIFT_CONFLICT',
        overlap.conflictReason || 'Shift overlaps with an existing assignment.',
        [{ field: 'startTime', message: overlap.conflictReason || 'Shift overlap detected.' }]
      );
    }

    const id = `sh-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    db.prepare(
      `INSERT INTO shifts (id, employee_id, employee_name, role, date, start_time, end_time, status, has_overlap_warning, overlap_warning_message)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      emp.id,
      emp.name,
      v.role,
      v.date,
      v.startTime,
      v.endTime,
      v.status,
      overlap.hasOverlap ? 1 : 0,
      overlap.hasOverlap ? overlap.conflictReason || null : null
    );

    const created = getAllShifts(db).find((s) => s.id === id)!;
    return sendSuccess(res, 201, 'Shift scheduled successfully.', {
      shift: created,
      overlap: {
        hasOverlap: overlap.hasOverlap,
        message: overlap.conflictReason,
      },
    });
  });

  router.delete('/:id', requireRole('admin', 'manager'), (req, res) => {
    const existing = db.prepare('SELECT id FROM shifts WHERE id = ?').get(req.params.id);
    if (!existing) {
      return sendError(res, 404, 'NOT_FOUND', `Shift "${req.params.id}" not found.`);
    }
    db.prepare('DELETE FROM shifts WHERE id = ?').run(req.params.id);
    return sendSuccess(res, 200, 'Shift deleted successfully.', null);
  });

  return router;
}
