import { User, Supplier, Ingredient, MenuItem, StockDelivery, Sale, Shift, OperatingExpense } from '../types';

export const initialUsers: User[] = [
  { id: 'usr-1', name: 'Bálint Vasa', email: 'balint@macar.az', role: 'admin' },
  { id: 'usr-2', name: 'Basam Abdulhakeem Ismaeel', email: 'basam@macar.az', role: 'manager' },
  { id: 'usr-3', name: 'Bilal Hasanov', email: 'bilal@macar.az', role: 'manager' },
  { id: 'usr-4', name: 'Leyla Aliyeva', email: 'leyla@macar.az', role: 'staff' },
  { id: 'usr-5', name: 'Elvin Mammadov', email: 'elvin@macar.az', role: 'staff' }
];

export const initialSuppliers: Supplier[] = [
  { id: 'sup-1', name: 'Caspian Prime Meats', contactPerson: 'Rashad Aliyev', phone: '+994 50 211 4455', email: 'orders@caspianmeats.az', category: 'Meat & Poultry', leadTimeDays: 2 },
  { id: 'sup-2', name: 'Absheron Organic Farms', contactPerson: 'Gunel Mammadova', phone: '+994 55 344 8899', email: 'supply@absheronfarm.az', category: 'Fresh Produce', leadTimeDays: 1 },
  { id: 'sup-3', name: 'Baku Dairy Collective', contactPerson: 'Farid Guliyev', phone: '+994 70 822 1133', email: 'sales@bakudairy.az', category: 'Dairy & Butter', leadTimeDays: 2 },
  { id: 'sup-4', name: 'Silk Road Gourmet Spices', contactPerson: 'Aysel Karimova', phone: '+994 12 498 7700', email: 'import@silkroadspices.az', category: 'Spices & Specialty', leadTimeDays: 3 }
];

export const initialIngredients: Ingredient[] = [
  { id: 'ing-1', name: 'Tender Lamb Shank', category: 'Meat', quantity: 18.5, unit: 'kg', unitCost: 14.50, reorderThreshold: 12.0, supplierId: 'sup-1', supplierName: 'Caspian Prime Meats', active: true },
  { id: 'ing-2', name: 'Prime Ribeye Beef', category: 'Meat', quantity: 8.5, unit: 'kg', unitCost: 22.00, reorderThreshold: 10.0, supplierId: 'sup-1', supplierName: 'Caspian Prime Meats', active: true }, // LOW STOCK!
  { id: 'ing-3', name: 'Absheron Saffron', category: 'Spices', quantity: 42.0, unit: 'g', unitCost: 12.00, reorderThreshold: 50.0, supplierId: 'sup-4', supplierName: 'Silk Road Gourmet Spices', active: true }, // LOW STOCK!
  { id: 'ing-4', name: 'Basmati Long Grain Rice', category: 'Grains', quantity: 48.0, unit: 'kg', unitCost: 4.20, reorderThreshold: 20.0, supplierId: 'sup-4', supplierName: 'Silk Road Gourmet Spices', active: true },
  { id: 'ing-5', name: 'Clarified Butter (Ghee)', category: 'Dairy', quantity: 15.0, unit: 'kg', unitCost: 11.00, reorderThreshold: 8.0, supplierId: 'sup-3', supplierName: 'Baku Dairy Collective', active: true },
  { id: 'ing-6', name: 'Buffalo Mozzarella', category: 'Dairy', quantity: 5.0, unit: 'kg', unitCost: 16.00, reorderThreshold: 6.0, supplierId: 'sup-3', supplierName: 'Baku Dairy Collective', active: true }, // LOW STOCK!
  { id: 'ing-7', name: 'Zira Heirloom Tomatoes', category: 'Produce', quantity: 26.0, unit: 'kg', unitCost: 2.20, reorderThreshold: 15.0, supplierId: 'sup-2', supplierName: 'Absheron Organic Farms', active: true },
  { id: 'ing-8', name: 'Fresh Herb Bouquet (Coriander & Dill)', category: 'Produce', quantity: 11.0, unit: 'kg', unitCost: 3.50, reorderThreshold: 5.0, supplierId: 'sup-2', supplierName: 'Absheron Organic Farms', active: true },
  { id: 'ing-9', name: 'Extra Virgin Olive Oil', category: 'Pantry', quantity: 16.0, unit: 'L', unitCost: 15.00, reorderThreshold: 8.0, supplierId: 'sup-4', supplierName: 'Silk Road Gourmet Spices', active: true },
  { id: 'ing-10', name: 'Traditional Tandoor Lavash', category: 'Bakery', quantity: 75.0, unit: 'pcs', unitCost: 0.40, reorderThreshold: 40.0, supplierId: 'sup-2', supplierName: 'Absheron Organic Farms', active: true }
];

export const initialMenuItems: MenuItem[] = [
  {
    id: 'menu-1',
    name: 'Royal Shah Pilaf with Chestnuts',
    category: 'Main Course',
    sellingPrice: 28.00,
    description: 'Signature celebratory rice baked inside crispy lavash crust with saffron-infused lamb, apricots, and golden chestnuts.',
    recipe: [
      { ingredientId: 'ing-1', quantity: 0.35, unit: 'kg' }, // 5.08 AZN
      { ingredientId: 'ing-4', quantity: 0.25, unit: 'kg' }, // 1.05 AZN
      { ingredientId: 'ing-3', quantity: 0.30, unit: 'g' },  // 3.60 AZN
      { ingredientId: 'ing-5', quantity: 0.08, unit: 'kg' }, // 0.88 AZN
      { ingredientId: 'ing-10', quantity: 2, unit: 'pcs' }   // 0.80 AZN -> Total Cost ~ 11.41 AZN
    ]
  },
  {
    id: 'menu-2',
    name: 'Charcoal-Grilled Prime Ribeye (300g)',
    category: 'Main Course',
    sellingPrice: 38.00,
    description: 'Dry-aged prime ribeye seared over organic coals, finished with rosemary garlic butter and roasted Zira tomatoes.',
    recipe: [
      { ingredientId: 'ing-2', quantity: 0.35, unit: 'kg' }, // 7.70 AZN
      { ingredientId: 'ing-5', quantity: 0.04, unit: 'kg' }, // 0.44 AZN
      { ingredientId: 'ing-7', quantity: 0.15, unit: 'kg' }, // 0.33 AZN
      { ingredientId: 'ing-8', quantity: 0.03, unit: 'kg' }  // 0.11 AZN -> Total Cost ~ 8.58 AZN
    ]
  },
  {
    id: 'menu-3',
    name: 'Zira Tomato & Buffalo Mozzarella Salad',
    category: 'Appetizer',
    sellingPrice: 14.50,
    description: 'Sweet Zira tomatoes, buffalo mozzarella, cold-pressed Absheron olive oil, fresh purple basil, and pomegranate glaze.',
    recipe: [
      { ingredientId: 'ing-7', quantity: 0.25, unit: 'kg' }, // 0.55 AZN
      { ingredientId: 'ing-6', quantity: 0.12, unit: 'kg' }, // 1.92 AZN
      { ingredientId: 'ing-9', quantity: 0.03, unit: 'L' },  // 0.45 AZN
      { ingredientId: 'ing-8', quantity: 0.02, unit: 'kg' }  // 0.07 AZN -> Total Cost ~ 2.99 AZN
    ]
  },
  {
    id: 'menu-4',
    name: 'Traditional Clay-Pot Piti Soup',
    category: 'Main Course',
    sellingPrice: 16.00,
    description: 'Slow-simmered lamb tenderloin, yellow split peas, and saffron broth served with sumac and warm tandoor lavash.',
    recipe: [
      { ingredientId: 'ing-1', quantity: 0.25, unit: 'kg' }, // 3.63 AZN
      { ingredientId: 'ing-3', quantity: 0.15, unit: 'g' },  // 1.80 AZN
      { ingredientId: 'ing-7', quantity: 0.10, unit: 'kg' }, // 0.22 AZN
      { ingredientId: 'ing-10', quantity: 1, unit: 'pcs' }   // 0.40 AZN -> Total Cost ~ 6.05 AZN
    ]
  }
];

export const initialDeliveries: StockDelivery[] = [
  {
    id: 'del-101',
    date: '2026-10-18T10:30:00Z',
    supplierId: 'sup-1',
    supplierName: 'Caspian Prime Meats',
    ingredientId: 'ing-1',
    ingredientName: 'Tender Lamb Shank',
    quantity: 20,
    unit: 'kg',
    unitCost: 14.50,
    totalCost: 290.00,
    invoiceNumber: 'INV-CPM-8492'
  },
  {
    id: 'del-102',
    date: '2026-10-19T08:15:00Z',
    supplierId: 'sup-2',
    supplierName: 'Absheron Organic Farms',
    ingredientId: 'ing-7',
    ingredientName: 'Zira Heirloom Tomatoes',
    quantity: 30,
    unit: 'kg',
    unitCost: 2.20,
    totalCost: 66.00,
    invoiceNumber: 'INV-AOF-3101'
  }
];

export const initialSales: Sale[] = [
  {
    id: 'sale-1',
    timestamp: '2026-10-17T13:30:00Z',
    staffName: 'Leyla Aliyeva',
    items: [
      { menuItemId: 'menu-1', name: 'Royal Shah Pilaf with Chestnuts', quantity: 4, unitPrice: 28.00, foodCost: 11.41 },
      { menuItemId: 'menu-3', name: 'Zira Tomato & Buffalo Mozzarella Salad', quantity: 3, unitPrice: 14.50, foodCost: 2.99 }
    ],
    totalRevenue: 155.50,
    totalFoodCost: 54.61,
    grossProfit: 100.89
  },
  {
    id: 'sale-2',
    timestamp: '2026-10-18T19:45:00Z',
    staffName: 'Elvin Mammadov',
    items: [
      { menuItemId: 'menu-2', name: 'Charcoal-Grilled Prime Ribeye (300g)', quantity: 5, unitPrice: 38.00, foodCost: 8.58 },
      { menuItemId: 'menu-4', name: 'Traditional Clay-Pot Piti Soup', quantity: 3, unitPrice: 16.00, foodCost: 6.05 }
    ],
    totalRevenue: 238.00,
    totalFoodCost: 61.05,
    grossProfit: 176.95
  },
  {
    id: 'sale-3',
    timestamp: '2026-10-19T14:15:00Z',
    staffName: 'Leyla Aliyeva',
    items: [
      { menuItemId: 'menu-1', name: 'Royal Shah Pilaf with Chestnuts', quantity: 6, unitPrice: 28.00, foodCost: 11.41 },
      { menuItemId: 'menu-2', name: 'Charcoal-Grilled Prime Ribeye (300g)', quantity: 3, unitPrice: 38.00, foodCost: 8.58 },
      { menuItemId: 'menu-3', name: 'Zira Tomato & Buffalo Mozzarella Salad', quantity: 4, unitPrice: 14.50, foodCost: 2.99 }
    ],
    totalRevenue: 340.00,
    totalFoodCost: 106.16,
    grossProfit: 233.84
  },
  {
    id: 'sale-4',
    timestamp: '2026-10-20T12:00:00Z',
    staffName: 'Elvin Mammadov',
    items: [
      { menuItemId: 'menu-1', name: 'Royal Shah Pilaf with Chestnuts', quantity: 2, unitPrice: 28.00, foodCost: 11.41 },
      { menuItemId: 'menu-4', name: 'Traditional Clay-Pot Piti Soup', quantity: 4, unitPrice: 16.00, foodCost: 6.05 }
    ],
    totalRevenue: 120.00,
    totalFoodCost: 47.02,
    grossProfit: 72.98
  }
];

export const initialShifts: Shift[] = [
  { id: 'sh-1', employeeId: 'usr-4', employeeName: 'Leyla Aliyeva', role: 'Head Waiter', date: '2026-10-20', startTime: '09:00', endTime: '16:00', status: 'confirmed' },
  { id: 'sh-2', employeeId: 'usr-5', employeeName: 'Elvin Mammadov', role: 'Line Chef', date: '2026-10-20', startTime: '15:00', endTime: '23:00', status: 'confirmed' },
  { id: 'sh-3', employeeId: 'usr-4', employeeName: 'Leyla Aliyeva', role: 'Evening Supervisor', date: '2026-10-21', startTime: '16:00', endTime: '00:00', status: 'scheduled' },
  { id: 'sh-4', employeeId: 'usr-5', employeeName: 'Elvin Mammadov', role: 'Prep Cook', date: '2026-10-21', startTime: '10:00', endTime: '17:00', status: 'scheduled' }
];

export const initialExpenses: OperatingExpense[] = [
  { id: 'exp-1', date: '2026-10-01', category: 'Rent', amount: 3200.00, description: 'Monthly commercial restaurant lease at Fountain Square' },
  { id: 'exp-2', date: '2026-10-05', category: 'Utilities', amount: 460.00, description: 'Natural gas, electricity, and water utilities' },
  { id: 'exp-3', date: '2026-10-15', category: 'Staff Wages', amount: 2200.00, description: 'Mid-month kitchen and floor team payroll' },
  { id: 'exp-4', date: '2026-10-18', category: 'Equipment Maintenance', amount: 140.00, description: 'Espresso machine filter & refrigeration check' }
];
