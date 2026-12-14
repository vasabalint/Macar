import { useEffect, useState } from 'react';
import {
  User,
  UserRole,
  Ingredient,
  Supplier,
  MenuItem,
  StockDelivery,
  Sale,
  Shift,
  OperatingExpense,
  MonitoringStatus,
  AIStatus,
  ToastMessage,
} from '../types';
import {
  initialUsers,
  initialSuppliers,
  initialIngredients,
  initialMenuItems,
  initialDeliveries,
  initialSales,
  initialShifts,
  initialExpenses,
} from './initialData';
import { apiRequest, getAuthToken, setAuthToken } from './apiClient';
import { detectShiftOverlap } from '../business/index.ts';

interface AppState {
  currentUser: User;
  users: User[];
  suppliers: Supplier[];
  ingredients: Ingredient[];
  menuItems: MenuItem[];
  deliveries: StockDelivery[];
  sales: Sale[];
  shifts: Shift[];
  expenses: OperatingExpense[];
  monitoring: MonitoringStatus | null;
  aiStatus: AIStatus | null;
  isLoading: boolean;
  isBackendDown: boolean;
  toast: ToastMessage | null;
}

interface BootstrapPayload {
  currentUser: User;
  users: User[];
  suppliers: Supplier[];
  ingredients: Ingredient[];
  menuItems: MenuItem[];
  deliveries: StockDelivery[];
  sales: Sale[];
  shifts: Shift[];
  expenses: OperatingExpense[];
  monitoring: MonitoringStatus | null;
  aiStatus: AIStatus | null;
}

class Store {
  private state: AppState;
  private listeners: Set<() => void> = new Set();
  private toastTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.state = {
      currentUser: initialUsers[0],
      users: initialUsers,
      suppliers: initialSuppliers,
      ingredients: initialIngredients,
      menuItems: initialMenuItems,
      deliveries: initialDeliveries,
      sales: initialSales,
      shifts: initialShifts,
      expenses: initialExpenses,
      monitoring: null,
      aiStatus: null,
      isLoading: true,
      isBackendDown: false,
      toast: null,
    };

    if (typeof window !== 'undefined') {
      void this.initialize();
    }
  }

  private notify() {
    this.listeners.forEach((fn) => fn());
  }

  subscribe(listener: () => void) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  getState(): AppState {
    return this.state;
  }

  showToast(text: string, variant: ToastMessage['variant'] = 'info') {
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.state = {
      ...this.state,
      toast: { id: Date.now(), text, variant },
    };
    this.notify();
    this.toastTimer = setTimeout(() => {
      this.state = { ...this.state, toast: null };
      this.notify();
    }, 4500);
  }

  dismissToast() {
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.state = { ...this.state, toast: null };
    this.notify();
  }

  async initialize(): Promise<void> {
    this.state = { ...this.state, isLoading: true };
    this.notify();

    try {
      if (!getAuthToken()) {
        const login = await apiRequest<{ user: User; token: string }>('/api/v1/auth/login', {
          method: 'POST',
          body: JSON.stringify({ userId: 'usr-1' }),
        });
        setAuthToken(login.token);
      }
      await this.refreshAll();
    } catch (err) {
      this.state = {
        ...this.state,
        isLoading: false,
        isBackendDown: true,
      };
      this.notify();
      const msg = err instanceof Error ? err.message : 'Backend connection error';
      this.showToast(`Backend offline (${msg}). Start server on port 3000.`, 'error');
    }
  }

  async refreshAll(): Promise<void> {
    const data = await apiRequest<BootstrapPayload>('/api/v1/bootstrap');
    this.state = {
      ...this.state,
      currentUser: data.currentUser,
      users: data.users,
      suppliers: data.suppliers,
      ingredients: data.ingredients,
      menuItems: data.menuItems,
      deliveries: data.deliveries,
      sales: data.sales,
      shifts: data.shifts,
      expenses: data.expenses,
      monitoring: data.monitoring,
      aiStatus: data.aiStatus,
      isLoading: false,
      isBackendDown: false,
    };
    this.notify();
  }

  async refreshMonitoring(): Promise<void> {
    if (this.state.currentUser.role === 'staff') return;
    const monitoring = await apiRequest<MonitoringStatus>('/api/v1/monitoring/status');
    this.state = { ...this.state, monitoring, isBackendDown: false };
    this.notify();
  }

  // --- FR-01: Authentication & Roles ---
  async setCurrentUser(user: User): Promise<void> {
    const login = await apiRequest<{ user: User; token: string }>('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ userId: user.id }),
    });
    setAuthToken(login.token);
    await this.refreshAll();
    this.showToast(`Switched session to ${login.user.name} (${login.user.role.toUpperCase()})`, 'info');
  }

  async loginWithCredentials(email: string, password: string): Promise<User> {
    const login = await apiRequest<{ user: User; token: string }>('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setAuthToken(login.token);
    await this.refreshAll();
    this.showToast(`Signed in as ${login.user.name} (${login.user.role.toUpperCase()})`, 'success');
    return login.user;
  }

  async setUserRole(role: UserRole): Promise<void> {
    const matched = this.state.users.find((u) => u.role === role);
    if (matched) {
      await this.setCurrentUser(matched);
    }
  }

  // --- FR-02 & FR-07: Ingredients ---
  async addIngredient(data: Omit<Ingredient, 'id' | 'active'>) {
    const created = await apiRequest<Ingredient>('/api/v1/ingredients', {
      method: 'POST',
      body: JSON.stringify({
        ...data,
        quantity: Number(data.quantity),
        unitCost: Number(data.unitCost),
        reorderThreshold: Number(data.reorderThreshold),
      }),
    });
    await this.refreshAll();
    this.showToast(`Added ingredient "${created.name}" to SQLite inventory.`, 'success');
    return created;
  }

  async updateIngredient(id: string, data: Partial<Ingredient>) {
    await apiRequest<Ingredient>(`/api/v1/ingredients/${id}`, {
      method: 'PUT',
      body: JSON.stringify({
        ...data,
        ...(data.quantity !== undefined ? { quantity: Number(data.quantity) } : {}),
        ...(data.unitCost !== undefined ? { unitCost: Number(data.unitCost) } : {}),
        ...(data.reorderThreshold !== undefined
          ? { reorderThreshold: Number(data.reorderThreshold) }
          : {}),
      }),
    });
    await this.refreshAll();
    this.showToast('Ingredient updated and recipe costs recalculated.', 'success');
  }

  async deactivateIngredient(id: string) {
    await apiRequest<null>(`/api/v1/ingredients/${id}`, { method: 'DELETE' });
    await this.refreshAll();
    this.showToast('Ingredient deactivated in inventory.', 'info');
  }

  // --- FR-03: Suppliers & Deliveries ---
  async addSupplier(data: Omit<Supplier, 'id'>) {
    const created = await apiRequest<Supplier>('/api/v1/suppliers', {
      method: 'POST',
      body: JSON.stringify({
        ...data,
        leadTimeDays: Number(data.leadTimeDays) || 0,
      }),
    });
    await this.refreshAll();
    this.showToast(`Registered supplier "${created.name}".`, 'success');
    return created;
  }

  async recordStockDelivery(data: {
    supplierId: string;
    ingredientId: string;
    quantity: number;
    unitCost?: number;
    invoiceNumber?: string;
  }) {
    const res = await apiRequest<{ delivery: StockDelivery; updatedIngredient: Ingredient }>(
      '/api/v1/deliveries',
      {
        method: 'POST',
        body: JSON.stringify({
          ...data,
          quantity: Number(data.quantity),
          ...(data.unitCost !== undefined ? { unitCost: Number(data.unitCost) } : {}),
        }),
      }
    );
    await this.refreshAll();
    this.showToast(
      `Delivery ${res.delivery.invoiceNumber} persisted (+${res.delivery.quantity} ${res.delivery.unit}).`,
      'success'
    );
    return res.delivery;
  }

  // --- FR-04 & FR-05: Menu & Recipes ---
  async addMenuItem(data: Omit<MenuItem, 'id'>) {
    const created = await apiRequest<MenuItem>('/api/v1/menu-items', {
      method: 'POST',
      body: JSON.stringify({
        name: data.name,
        category: data.category,
        sellingPrice: Number(data.sellingPrice),
        description: data.description || '',
        isAvailable: data.isAvailable ?? true,
        recipe: data.recipe || [],
      }),
    });
    await this.refreshAll();
    this.showToast(`Created menu item "${created.name}".`, 'success');
    return created;
  }

  async updateMenuItem(id: string, data: Omit<MenuItem, 'id'>) {
    const updated = await apiRequest<MenuItem>(`/api/v1/menu-items/${id}`, {
      method: 'PUT',
      body: JSON.stringify({
        name: data.name,
        category: data.category,
        sellingPrice: Number(data.sellingPrice),
        description: data.description || '',
        isAvailable: data.isAvailable ?? true,
        recipe: data.recipe || [],
      }),
    });
    await this.refreshAll();
    this.showToast(`Updated "${updated.name}".`, 'success');
    return updated;
  }

  async deleteMenuItem(id: string) {
    await apiRequest<null>(`/api/v1/menu-items/${id}`, { method: 'DELETE' });
    await this.refreshAll();
    this.showToast('Menu item deleted from SQLite database.', 'info');
  }

  // --- FR-06: POS Sales & Atomic Stock Deduction ---
  async recordSale(items: { menuItemId: string; quantity: number }[], staffName: string) {
    const res = await apiRequest<{
      sale: Sale;
      stockDeductions: Array<{
        ingredientId: string;
        name: string;
        deducted: number;
        remaining: number;
        unit: string;
        isLowStock: boolean;
        isStockOut: boolean;
      }>;
    }>('/api/v1/sales', {
      method: 'POST',
      body: JSON.stringify({ items, staffName }),
    });
    await this.refreshAll();
    return res;
  }

  // --- FR-08 & FR-12: Shifts ---
  checkShiftOverlap(
    employeeId: string,
    date: string,
    startTime: string,
    endTime: string,
    excludeId?: string
  ) {
    const check = detectShiftOverlap(
      this.state.shifts,
      { employeeId, date, startTime, endTime },
      excludeId
    );
    return {
      hasOverlap: check.hasOverlap,
      conflictingShift: check.conflictingShift,
      message: check.conflictReason,
    };
  }

  async addShift(shiftData: Omit<Shift, 'id'> & { allowOverlap?: boolean }) {
    const res = await apiRequest<{
      shift: Shift;
      overlap: { hasOverlap: boolean; message?: string };
    }>('/api/v1/shifts', {
      method: 'POST',
      body: JSON.stringify(shiftData),
    });
    await this.refreshAll();
    this.showToast(`Assigned shift for ${res.shift.employeeName}.`, 'success');
    return res;
  }

  async deleteShift(id: string) {
    await apiRequest<null>(`/api/v1/shifts/${id}`, { method: 'DELETE' });
    await this.refreshAll();
    this.showToast('Shift removed.', 'info');
  }

  // --- FR-13: Expenses ---
  async addExpense(data: Omit<OperatingExpense, 'id'>) {
    const exp = await apiRequest<OperatingExpense>('/api/v1/expenses', {
      method: 'POST',
      body: JSON.stringify({
        ...data,
        amount: Number(data.amount),
      }),
    });
    await this.refreshAll();
    this.showToast(`Recorded ${exp.category} expense (${exp.amount.toFixed(2)} AZN).`, 'success');
    return exp;
  }

  // --- Monitoring & Alerts ---
  async simulateIncident(scenario: string) {
    const res = await apiRequest<{ message: string; status: MonitoringStatus }>(
      '/api/v1/monitoring/simulate',
      {
        method: 'POST',
        body: JSON.stringify({ scenario }),
      }
    );
    this.state = { ...this.state, monitoring: res.status };
    this.notify();
    return res.message;
  }

  async sendTestTelegramAlert() {
    const res = await apiRequest<{ status: MonitoringStatus }>(
      '/api/v1/monitoring/test-alert',
      { method: 'POST' }
    );
    this.state = { ...this.state, monitoring: res.status };
    this.notify();
    return res.status;
  }

  async updateTelegramChatId(chatId: string) {
    await apiRequest('/api/v1/monitoring/config', {
      method: 'POST',
      body: JSON.stringify({ chatId }),
    });
    await this.refreshMonitoring();
    this.showToast('Telegram Chat ID updated on backend.', 'success');
  }

  async clearAlerts() {
    await apiRequest('/api/v1/monitoring/alerts', { method: 'DELETE' });
    await this.refreshMonitoring();
    this.showToast('Incident alert history cleared.', 'info');
  }

  async resetAllData() {
    await apiRequest('/api/v1/system/reset', { method: 'POST' });
    await this.refreshAll();
    this.showToast('SQLite database restored to initial Baku Bistro seed state.', 'success');
  }
}

export const store = new Store();

export function useStore() {
  const [state, setState] = useState<AppState>(store.getState());

  useEffect(() => {
    const unsub = store.subscribe(() => {
      setState({ ...store.getState() });
    });
    return unsub;
  }, []);

  return state;
}
