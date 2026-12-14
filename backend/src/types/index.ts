export type UserRole = 'admin' | 'manager' | 'staff';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  token?: string;
  studentId?: string | null;
}

export const INGREDIENT_UNITS = ['kg', 'g', 'L', 'ml', 'pcs'] as const;
export type IngredientUnit = (typeof INGREDIENT_UNITS)[number];

export const INGREDIENT_CATEGORIES = [
  'Meat',
  'Dairy',
  'Produce',
  'Grains',
  'Spices',
  'Bakery',
  'Pantry',
  'Beverage',
] as const;
export type IngredientCategory = (typeof INGREDIENT_CATEGORIES)[number];

export interface Ingredient {
  id: string;
  name: string;
  category: IngredientCategory;
  quantity: number;
  unit: IngredientUnit;
  unitCost: number;
  reorderThreshold: number;
  supplierId: string;
  supplierName?: string;
  active: boolean;
  lastUpdated?: string;
}

export interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  category: string;
  leadTimeDays: number;
}

export interface StockDelivery {
  id: string;
  date: string;
  supplierId: string;
  supplierName: string;
  ingredientId: string;
  ingredientName: string;
  quantity: number;
  unit: string;
  unitCost: number;
  totalCost: number;
  invoiceNumber: string;
}

export interface RecipeIngredient {
  ingredientId: string;
  quantity: number;
  unit: string;
}

export const MENU_CATEGORIES = ['Main Course', 'Appetizer', 'Dessert', 'Beverage'] as const;
export type MenuCategory = (typeof MENU_CATEGORIES)[number];

export const MENU_CATEGORY_ALIASES: Record<string, MenuCategory> = {
  starter: 'Appetizer',
  appetizer: 'Appetizer',
  'main course': 'Main Course',
  main: 'Main Course',
  dessert: 'Dessert',
  drink: 'Beverage',
  beverage: 'Beverage',
};

export interface MenuItem {
  id: string;
  name: string;
  category: MenuCategory;
  sellingPrice: number;
  description: string;
  isAvailable: boolean;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
  recipe: RecipeIngredient[];
  estimatedFoodCost?: number;
  grossMargin?: number;
  grossMarginPercent?: number;
  foodCostPercent?: number;
}

export interface SaleItem {
  menuItemId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  foodCost: number;
}

export interface Sale {
  id: string;
  timestamp: string;
  staffId?: string | null;
  staffName: string;
  items: SaleItem[];
  totalRevenue: number;
  totalFoodCost: number;
  grossProfit: number;
}

export const SHIFT_STATUSES = ['scheduled', 'confirmed', 'completed'] as const;
export type ShiftStatus = (typeof SHIFT_STATUSES)[number];

export interface Shift {
  id: string;
  employeeId: string;
  employeeName: string;
  role: string;
  date: string;
  startTime: string;
  endTime: string;
  status: ShiftStatus;
  hasOverlapWarning?: boolean;
  overlapWarningMessage?: string | null;
}

export const EXPENSE_CATEGORIES = [
  'Rent',
  'Utilities',
  'Staff Wages',
  'Equipment Maintenance',
  'Marketing',
  'Miscellaneous',
] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export interface OperatingExpense {
  id: string;
  date: string;
  category: ExpenseCategory;
  amount: number;
  description: string;
}

export type MetricCategory = 'SYSTEM' | 'BUSINESS' | 'AI';

export interface MonitoredMetric {
  id: string;
  category: MetricCategory;
  label: string;
  currentValue: number;
  currentValueDisplay: string;
  thresholdValue: number;
  thresholdDisplay: string;
  isBreached: boolean;
  reason: string;
  responseSteps: string[];
}

export interface AlertRecord {
  id: string;
  category: MetricCategory;
  metricName: string;
  measuredValue: string;
  thresholdValue: string;
  severity: 'ALERT' | 'WARNING' | 'INFO';
  alertType: string;
  message: string;
  ruleMatched: string;
  reason: string;
  responseSteps: string;
  status: 'sent' | 'mock_delivered' | 'failed';
  detail?: string;
  timestamp: string;
}

export interface AIRecommendation {
  id: string;
  type: 'COST_REDUCTION' | 'INVENTORY_SHORTAGE' | 'MENU_ENGINEERING';
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  title: string;
  detail: string;
  estimatedSavings: string;
}
