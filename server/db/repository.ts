import { DatabaseSync } from 'node:sqlite';
import { calculateMenuItemEconomics } from '../domain';
import {
  AlertRecord,
  Ingredient,
  MenuCategory,
  MenuItem,
  OperatingExpense,
  RecipeIngredient,
  Sale,
  SaleItem,
  Shift,
  StockDelivery,
  Supplier,
  User,
} from '../domainTypes';

export function getAllUsers(db: DatabaseSync): User[] {
  const rows = db.prepare('SELECT id, name, email, role, student_id FROM users ORDER BY id').all() as Array<{
    id: string;
    name: string;
    email: string;
    role: User['role'];
    student_id: string | null;
  }>;
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    email: r.email,
    role: r.role,
    studentId: r.student_id,
  }));
}

export function getAllSuppliers(db: DatabaseSync): Supplier[] {
  const rows = db.prepare('SELECT * FROM suppliers ORDER BY name').all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    contactPerson: String(r.contact_person),
    phone: String(r.phone),
    email: String(r.email),
    category: String(r.category),
    leadTimeDays: Number(r.lead_time_days),
  }));
}

export function getAllIngredients(db: DatabaseSync, includeInactive = false): Ingredient[] {
  const sql = `
    SELECT i.*, s.name AS supplier_name
    FROM ingredients i
    JOIN suppliers s ON s.id = i.supplier_id
    ${includeInactive ? '' : 'WHERE i.active = 1'}
    ORDER BY i.id
  `;
  const rows = db.prepare(sql).all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    category: String(r.category) as Ingredient['category'],
    quantity: Number(r.quantity),
    unit: String(r.unit) as Ingredient['unit'],
    unitCost: Number(r.unit_cost),
    reorderThreshold: Number(r.reorder_threshold),
    supplierId: String(r.supplier_id),
    supplierName: String(r.supplier_name),
    active: Number(r.active) === 1,
    lastUpdated: String(r.last_updated),
  }));
}

export function getAllMenuItems(db: DatabaseSync, ingredientsCache?: Ingredient[]): MenuItem[] {
  const ingredients = ingredientsCache || getAllIngredients(db, true);
  const itemRows = db.prepare('SELECT * FROM menu_items ORDER BY created_at, id').all() as Array<Record<string, unknown>>;
  const recipeRows = db.prepare('SELECT * FROM recipe_ingredients').all() as Array<Record<string, unknown>>;

  const recipeMap = new Map<string, RecipeIngredient[]>();
  for (const r of recipeRows) {
    const mid = String(r.menu_item_id);
    const list = recipeMap.get(mid) || [];
    list.push({
      ingredientId: String(r.ingredient_id),
      quantity: Number(r.quantity),
      unit: String(r.unit),
    });
    recipeMap.set(mid, list);
  }

  return itemRows.map((row) => {
    const recipe = recipeMap.get(String(row.id)) || [];
    const sellingPrice = Number(row.selling_price);
    const econ = calculateMenuItemEconomics({ sellingPrice, recipe }, ingredients);
    return {
      id: String(row.id),
      name: String(row.name),
      category: String(row.category) as MenuCategory,
      sellingPrice,
      description: String(row.description),
      isAvailable: Number(row.is_available) === 1,
      ownerId: String(row.owner_id),
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at),
      recipe,
      estimatedFoodCost: econ.estimatedFoodCost,
      grossMargin: econ.grossMargin,
      grossMarginPercent: econ.grossMarginPercent,
      foodCostPercent: econ.foodCostPercent,
    };
  });
}

export function getAllDeliveries(db: DatabaseSync): StockDelivery[] {
  const rows = db
    .prepare(
      `SELECT d.*, s.name AS supplier_name, i.name AS ingredient_name
       FROM deliveries d
       JOIN suppliers s ON s.id = d.supplier_id
       JOIN ingredients i ON i.id = d.ingredient_id
       ORDER BY d.date DESC`
    )
    .all() as Array<Record<string, unknown>>;

  return rows.map((r) => ({
    id: String(r.id),
    date: String(r.date),
    supplierId: String(r.supplier_id),
    supplierName: String(r.supplier_name),
    ingredientId: String(r.ingredient_id),
    ingredientName: String(r.ingredient_name),
    quantity: Number(r.quantity),
    unit: String(r.unit),
    unitCost: Number(r.unit_cost),
    totalCost: Number(r.total_cost),
    invoiceNumber: String(r.invoice_number),
  }));
}

export function getAllSales(db: DatabaseSync): Sale[] {
  const saleRows = db.prepare('SELECT * FROM sales ORDER BY timestamp DESC').all() as Array<Record<string, unknown>>;
  const itemRows = db.prepare('SELECT * FROM sale_items').all() as Array<Record<string, unknown>>;

  const itemMap = new Map<string, SaleItem[]>();
  for (const r of itemRows) {
    const sid = String(r.sale_id);
    const list = itemMap.get(sid) || [];
    list.push({
      menuItemId: String(r.menu_item_id),
      name: String(r.name),
      quantity: Number(r.quantity),
      unitPrice: Number(r.unit_price),
      foodCost: Number(r.food_cost),
    });
    itemMap.set(sid, list);
  }

  return saleRows.map((r) => ({
    id: String(r.id),
    timestamp: String(r.timestamp),
    staffId: r.staff_id ? String(r.staff_id) : null,
    staffName: String(r.staff_name),
    items: itemMap.get(String(r.id)) || [],
    totalRevenue: Number(r.total_revenue),
    totalFoodCost: Number(r.total_food_cost),
    grossProfit: Number(r.gross_profit),
  }));
}

export function getAllShifts(db: DatabaseSync): Shift[] {
  const rows = db.prepare('SELECT * FROM shifts ORDER BY date, start_time').all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    employeeId: String(r.employee_id),
    employeeName: String(r.employee_name),
    role: String(r.role),
    date: String(r.date),
    startTime: String(r.start_time),
    endTime: String(r.end_time),
    status: String(r.status) as Shift['status'],
    hasOverlapWarning: Number(r.has_overlap_warning) === 1,
    overlapWarningMessage: r.overlap_warning_message ? String(r.overlap_warning_message) : undefined,
  }));
}

export function getAllExpenses(db: DatabaseSync): OperatingExpense[] {
  const rows = db.prepare('SELECT * FROM expenses ORDER BY date DESC').all() as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    date: String(r.date),
    category: String(r.category) as OperatingExpense['category'],
    amount: Number(r.amount),
    description: String(r.description),
  }));
}

export function getAllAlerts(db: DatabaseSync, limit = 50): AlertRecord[] {
  const rows = db
    .prepare('SELECT * FROM alerts ORDER BY timestamp DESC LIMIT ?')
    .all(limit) as Array<Record<string, unknown>>;
  return rows.map((r) => ({
    id: String(r.id),
    category: String(r.category) as AlertRecord['category'],
    metricName: String(r.metric_name),
    measuredValue: String(r.measured_value),
    thresholdValue: String(r.threshold_value),
    severity: String(r.severity) as AlertRecord['severity'],
    alertType: String(r.alert_type),
    message: String(r.message),
    ruleMatched: String(r.rule_matched),
    reason: String(r.reason),
    responseSteps: String(r.response_steps),
    status: String(r.status) as AlertRecord['status'],
    detail: r.detail ? String(r.detail) : undefined,
    timestamp: String(r.timestamp),
  }));
}
