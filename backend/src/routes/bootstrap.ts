import { Router } from 'express';
import { DatabaseSync } from 'node:sqlite';
import {
  getAllDeliveries,
  getAllExpenses,
  getAllIngredients,
  getAllMenuItems,
  getAllSales,
  getAllShifts,
  getAllSuppliers,
  getAllUsers,
} from '../db/repository';
import { AIService } from '../services/aiService';
import { MonitoringService } from '../services/monitoringService';
import { sendSuccess } from '../utils/respond';

export function createBootstrapRouter(
  db: DatabaseSync,
  monitoring: MonitoringService,
  aiService: AIService
): Router {
  const router = Router();

  router.get('/', (req, res) => {
    const isStaff = req.user!.role === 'staff';
    const ingredients = getAllIngredients(db, false);
    const menuItems = getAllMenuItems(db, ingredients);

    return sendSuccess(res, 200, 'Platform snapshot loaded from SQLite.', {
      currentUser: req.user,
      users: getAllUsers(db),
      suppliers: getAllSuppliers(db),
      ingredients,
      menuItems,
      deliveries: getAllDeliveries(db),
      sales: getAllSales(db),
      shifts: getAllShifts(db),
      expenses: isStaff ? [] : getAllExpenses(db),
      monitoring: isStaff ? null : monitoring.getStatus(),
      aiStatus: isStaff ? null : aiService.getStatus(),
    });
  });

  return router;
}
