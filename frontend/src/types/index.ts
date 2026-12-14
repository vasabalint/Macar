export type UserRole = 'admin' | 'manager' | 'staff';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  studentId?: string | null;
  avatar?: string;
}

export interface Ingredient {
  id: string;
  name: string;
  category: 'Meat' | 'Dairy' | 'Produce' | 'Grains' | 'Spices' | 'Bakery' | 'Pantry' | 'Beverage';
  quantity: number;
  unit: 'kg' | 'g' | 'L' | 'ml' | 'pcs';
  unitCost: number; // in AZN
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
  quantity: number; // required per portion in ingredient's base unit
  unit: string;
}

export interface MenuItem {
  id: string;
  name: string;
  category: 'Main Course' | 'Appetizer' | 'Dessert' | 'Beverage';
  sellingPrice: number; // in AZN
  description: string;
  isAvailable?: boolean;
  ownerId?: string;
  recipe: RecipeIngredient[];
  // Calculated dynamically:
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
  staffName: string;
  items: SaleItem[];
  totalRevenue: number;
  totalFoodCost: number;
  grossProfit: number;
}

export interface Shift {
  id: string;
  employeeId: string;
  employeeName: string;
  role: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  status: 'scheduled' | 'confirmed' | 'completed';
  hasOverlapWarning?: boolean;
  overlapWarningMessage?: string;
}

export interface OperatingExpense {
  id: string;
  date: string;
  category: 'Rent' | 'Utilities' | 'Staff Wages' | 'Equipment Maintenance' | 'Marketing' | 'Miscellaneous';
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

export interface TelegramAlert {
  id: string;
  category: MetricCategory;
  metricName: string;
  measuredValue: string;
  thresholdValue: string;
  alertType: string;
  severity: 'ALERT' | 'WARNING' | 'INFO';
  message: string;
  ruleMatched: string;
  reason: string;
  responseSteps: string;
  timestamp: string;
  status: 'sent' | 'mock_delivered' | 'failed';
  detail?: string;
}

export interface MonitoringStatus {
  metrics: MonitoredMetric[];
  businessSnapshot: {
    ordersRecorded: number;
    totalRevenueAzn: number;
    lowStockCount: number;
    stockoutCount: number;
  };
  aiSnapshot: {
    totalCalls: number;
    fallbackCalls: number;
    fallbackRatePercent: number;
    lastLatencyMs: number;
  };
  telegram: {
    botConfigured: boolean;
    chatIdConfigured: boolean;
    chatIdMasked: string | null;
    botHandle: string;
  };
  alerts: TelegramAlert[];
}

export interface AIStatus {
  provider: string;
  keyConfigured: boolean;
  keyStoragePolicy: string;
  fallbackEngine: string;
  approachRationale: string;
  benchmarkSummary: {
    testCases: number;
    ruleRejectionAccuracyPercent: number;
    issueDetectionAccuracyPercent: number;
    fallbackRecoveryRatePercent: number;
  };
}

export interface AIRecommendation {
  id: string;
  type: 'COST_REDUCTION' | 'INVENTORY_SHORTAGE' | 'MENU_ENGINEERING';
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  title: string;
  detail: string;
  estimatedSavings: string;
}

export interface ToastMessage {
  id: number;
  text: string;
  variant: 'success' | 'error' | 'info';
}
