import {
  EXPENSE_CATEGORIES,
  ExpenseCategory,
  INGREDIENT_CATEGORIES,
  INGREDIENT_UNITS,
  IngredientCategory,
  IngredientUnit,
  SHIFT_STATUSES,
  ShiftStatus,
} from '../types';
import { ErrorDetail } from '../utils/respond';

export type OpValidationResult<T> =
  | { valid: true; value: T }
  | { valid: false; details: ErrorDetail[] };

function isNonEmptyString(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0;
}

function isNonNegativeFinite(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0;
}

function isPositiveFinite(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v) && v > 0;
}

function isCalendarDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function validateIngredientBody(body: unknown, isPartial = false): OpValidationResult<{
  name?: string;
  category?: IngredientCategory;
  quantity?: number;
  unit?: IngredientUnit;
  unitCost?: number;
  reorderThreshold?: number;
  supplierId?: string;
  active?: boolean;
}> {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return { valid: false, details: [{ field: 'body', message: 'Request body must be a JSON object.' }] };
  }
  const r = body as Record<string, unknown>;
  const details: ErrorDetail[] = [];

  if (!isPartial || Object.hasOwn(r, 'name')) {
    if (!isNonEmptyString(r.name) || r.name.trim().length < 2) {
      details.push({ field: 'name', message: 'Ingredient name must be at least 2 characters.' });
    }
  }
  if (!isPartial || Object.hasOwn(r, 'category')) {
    if (typeof r.category !== 'string' || !(INGREDIENT_CATEGORIES as readonly string[]).includes(r.category)) {
      details.push({ field: 'category', message: `Category must be one of: ${INGREDIENT_CATEGORIES.join(', ')}.` });
    }
  }
  if (!isPartial || Object.hasOwn(r, 'quantity')) {
    if (!isNonNegativeFinite(r.quantity)) {
      details.push({ field: 'quantity', message: 'Quantity must be a non-negative finite number.' });
    }
  }
  if (!isPartial || Object.hasOwn(r, 'unit')) {
    if (typeof r.unit !== 'string' || !(INGREDIENT_UNITS as readonly string[]).includes(r.unit)) {
      details.push({ field: 'unit', message: `Unit must be one of: ${INGREDIENT_UNITS.join(', ')}.` });
    }
  }
  if (!isPartial || Object.hasOwn(r, 'unitCost')) {
    if (!isNonNegativeFinite(r.unitCost)) {
      details.push({ field: 'unitCost', message: 'Unit cost must be a non-negative finite number.' });
    }
  }
  if (!isPartial || Object.hasOwn(r, 'reorderThreshold')) {
    if (!isNonNegativeFinite(r.reorderThreshold)) {
      details.push({ field: 'reorderThreshold', message: 'Reorder threshold must be a non-negative finite number.' });
    }
  }
  if (!isPartial || Object.hasOwn(r, 'supplierId')) {
    if (!isNonEmptyString(r.supplierId)) {
      details.push({ field: 'supplierId', message: 'supplierId is required.' });
    }
  }
  if (Object.hasOwn(r, 'active') && typeof r.active !== 'boolean') {
    details.push({ field: 'active', message: 'active must be a boolean.' });
  }

  if (details.length > 0) return { valid: false, details };

  return {
    valid: true,
    value: {
      ...(Object.hasOwn(r, 'name') ? { name: (r.name as string).trim() } : {}),
      ...(Object.hasOwn(r, 'category') ? { category: r.category as IngredientCategory } : {}),
      ...(Object.hasOwn(r, 'quantity') ? { quantity: r.quantity as number } : {}),
      ...(Object.hasOwn(r, 'unit') ? { unit: r.unit as IngredientUnit } : {}),
      ...(Object.hasOwn(r, 'unitCost') ? { unitCost: r.unitCost as number } : {}),
      ...(Object.hasOwn(r, 'reorderThreshold') ? { reorderThreshold: r.reorderThreshold as number } : {}),
      ...(Object.hasOwn(r, 'supplierId') ? { supplierId: (r.supplierId as string).trim() } : {}),
      ...(Object.hasOwn(r, 'active') ? { active: r.active as boolean } : {}),
    },
  };
}

export function validateSupplierBody(body: unknown): OpValidationResult<{
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  category: string;
  leadTimeDays: number;
}> {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return { valid: false, details: [{ field: 'body', message: 'Request body must be a JSON object.' }] };
  }
  const r = body as Record<string, unknown>;
  const details: ErrorDetail[] = [];

  if (!isNonEmptyString(r.name) || r.name.trim().length < 2) {
    details.push({ field: 'name', message: 'Supplier name is required (min 2 characters).' });
  }
  if (Object.hasOwn(r, 'contactPerson') && typeof r.contactPerson !== 'string') {
    details.push({ field: 'contactPerson', message: 'contactPerson must be a string.' });
  }
  if (Object.hasOwn(r, 'phone') && typeof r.phone !== 'string') {
    details.push({ field: 'phone', message: 'phone must be a string.' });
  }
  if (Object.hasOwn(r, 'email') && typeof r.email !== 'string') {
    details.push({ field: 'email', message: 'email must be a string.' });
  }
  if (Object.hasOwn(r, 'leadTimeDays') && (!isNonNegativeFinite(r.leadTimeDays) || !Number.isInteger(r.leadTimeDays))) {
    details.push({ field: 'leadTimeDays', message: 'leadTimeDays must be a non-negative integer.' });
  }

  if (details.length > 0) return { valid: false, details };
  return {
    valid: true,
    value: {
      name: (r.name as string).trim(),
      contactPerson: typeof r.contactPerson === 'string' ? r.contactPerson.trim() : '',
      phone: typeof r.phone === 'string' ? r.phone.trim() : '',
      email: typeof r.email === 'string' ? r.email.trim() : '',
      category: typeof r.category === 'string' && r.category.trim() ? r.category.trim() : 'General',
      leadTimeDays: typeof r.leadTimeDays === 'number' ? r.leadTimeDays : 2,
    },
  };
}

export function validateDeliveryBody(body: unknown): OpValidationResult<{
  supplierId: string;
  ingredientId: string;
  quantity: number;
  unitCost?: number;
  invoiceNumber: string;
}> {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return { valid: false, details: [{ field: 'body', message: 'Request body must be a JSON object.' }] };
  }
  const r = body as Record<string, unknown>;
  const details: ErrorDetail[] = [];

  if (!isNonEmptyString(r.supplierId)) {
    details.push({ field: 'supplierId', message: 'supplierId is required.' });
  }
  if (!isNonEmptyString(r.ingredientId)) {
    details.push({ field: 'ingredientId', message: 'ingredientId is required.' });
  }
  if (!isPositiveFinite(r.quantity)) {
    details.push({ field: 'quantity', message: 'Delivery quantity must be greater than 0.' });
  }
  if (r.unitCost !== undefined && !isNonNegativeFinite(r.unitCost)) {
    details.push({ field: 'unitCost', message: 'unitCost must be a non-negative finite number.' });
  }

  if (details.length > 0) return { valid: false, details };
  return {
    valid: true,
    value: {
      supplierId: (r.supplierId as string).trim(),
      ingredientId: (r.ingredientId as string).trim(),
      quantity: r.quantity as number,
      unitCost: r.unitCost as number | undefined,
      invoiceNumber:
        typeof r.invoiceNumber === 'string' && r.invoiceNumber.trim()
          ? r.invoiceNumber.trim()
          : `INV-${Math.floor(1000 + Math.random() * 9000)}`,
    },
  };
}

export function validateSaleBody(body: unknown): OpValidationResult<{
  items: { menuItemId: string; quantity: number }[];
  staffName?: string;
}> {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return { valid: false, details: [{ field: 'body', message: 'Request body must be a JSON object.' }] };
  }
  const r = body as Record<string, unknown>;
  const details: ErrorDetail[] = [];

  if (!Array.isArray(r.items) || r.items.length === 0) {
    details.push({ field: 'items', message: 'Sale must contain at least one menu item.' });
  } else {
    r.items.forEach((entry, idx) => {
      const item = entry as Record<string, unknown> | null;
      if (!item || typeof item !== 'object') {
        details.push({ field: `items[${idx}]`, message: 'Sale item must be an object.' });
        return;
      }
      if (!isNonEmptyString(item.menuItemId)) {
        details.push({ field: `items[${idx}].menuItemId`, message: 'menuItemId is required.' });
      }
      if (typeof item.quantity !== 'number' || !Number.isInteger(item.quantity) || item.quantity <= 0) {
        details.push({ field: `items[${idx}].quantity`, message: 'quantity must be a positive integer.' });
      }
    });
  }

  if (details.length > 0) return { valid: false, details };
  return {
    valid: true,
    value: {
      items: (r.items as { menuItemId: string; quantity: number }[]).map((i) => ({
        menuItemId: i.menuItemId.trim(),
        quantity: i.quantity,
      })),
      staffName: typeof r.staffName === 'string' && r.staffName.trim() ? r.staffName.trim() : undefined,
    },
  };
}

export function validateShiftBody(body: unknown): OpValidationResult<{
  employeeId: string;
  role: string;
  date: string;
  startTime: string;
  endTime: string;
  status: ShiftStatus;
  allowOverlap: boolean;
}> {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return { valid: false, details: [{ field: 'body', message: 'Request body must be a JSON object.' }] };
  }
  const r = body as Record<string, unknown>;
  const details: ErrorDetail[] = [];

  if (!isNonEmptyString(r.employeeId)) {
    details.push({ field: 'employeeId', message: 'employeeId is required.' });
  }
  if (!isNonEmptyString(r.role)) {
    details.push({ field: 'role', message: 'Shift role is required.' });
  }
  if (!isCalendarDate(r.date)) {
    details.push({ field: 'date', message: 'Date is required in YYYY-MM-DD format.' });
  }
  const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;
  if (typeof r.startTime !== 'string' || !timeRegex.test(r.startTime)) {
    details.push({ field: 'startTime', message: 'startTime must be in HH:mm format.' });
  }
  if (typeof r.endTime !== 'string' || !timeRegex.test(r.endTime)) {
    details.push({ field: 'endTime', message: 'endTime must be in HH:mm format.' });
  }
  if (typeof r.startTime === 'string' && typeof r.endTime === 'string' && timeRegex.test(r.startTime) && timeRegex.test(r.endTime) && r.endTime <= r.startTime) {
    details.push({ field: 'endTime', message: 'End time must be later than start time.' });
  }
  if (r.allowOverlap !== undefined && typeof r.allowOverlap !== 'boolean') {
    details.push({ field: 'allowOverlap', message: 'allowOverlap must be a boolean.' });
  }
  if (
    r.status !== undefined &&
    (typeof r.status !== 'string' || !(SHIFT_STATUSES as readonly string[]).includes(r.status))
  ) {
    details.push({ field: 'status', message: `status must be one of: ${SHIFT_STATUSES.join(', ')}.` });
  }

  if (details.length > 0) return { valid: false, details };
  return {
    valid: true,
    value: {
      employeeId: (r.employeeId as string).trim(),
      role: (r.role as string).trim(),
      date: r.date as string,
      startTime: r.startTime as string,
      endTime: r.endTime as string,
      status: (r.status as ShiftStatus) || 'scheduled',
      allowOverlap: r.allowOverlap === true,
    },
  };
}

export function validateExpenseBody(body: unknown): OpValidationResult<{
  date: string;
  category: ExpenseCategory;
  amount: number;
  description: string;
}> {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return { valid: false, details: [{ field: 'body', message: 'Request body must be a JSON object.' }] };
  }
  const r = body as Record<string, unknown>;
  const details: ErrorDetail[] = [];

  if (!isCalendarDate(r.date)) {
    details.push({ field: 'date', message: 'Date is required in YYYY-MM-DD format.' });
  }
  if (typeof r.category !== 'string' || !(EXPENSE_CATEGORIES as readonly string[]).includes(r.category)) {
    details.push({ field: 'category', message: `Category must be one of: ${EXPENSE_CATEGORIES.join(', ')}.` });
  }
  if (!isPositiveFinite(r.amount)) {
    details.push({ field: 'amount', message: 'Amount must be a finite number greater than 0.' });
  }
  if (!isNonEmptyString(r.description)) {
    details.push({ field: 'description', message: 'Description is required.' });
  }

  if (details.length > 0) return { valid: false, details };
  return {
    valid: true,
    value: {
      date: r.date as string,
      category: r.category as ExpenseCategory,
      amount: Math.round((r.amount as number) * 100) / 100,
      description: (r.description as string).trim(),
    },
  };
}
