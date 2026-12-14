import { DatabaseSync } from 'node:sqlite';
import { hashPassword } from '../utils/passwords';

export function seedDatabase(db: DatabaseSync): void {
  const existingUserCount = db.prepare('SELECT COUNT(*) AS cnt FROM users').get() as { cnt: number };
  if (existingUserCount.cnt > 0) return;

  const now = '2026-11-20T10:00:00.000Z';

  db.exec('BEGIN IMMEDIATE');
  try {
    const insertUser = db.prepare(
      'INSERT INTO users (id, name, email, password, role, student_id) VALUES (?, ?, ?, ?, ?, ?)'
    );
    insertUser.run('usr-1', 'Bálint Vasa', 'balint@macar.az', hashPassword('macar-admin'), 'admin', '27721');
    insertUser.run('usr-2', 'Basam Abdulhakeem Ismaeel', 'basam@macar.az', hashPassword('macar-manager'), 'manager', '18973');
    insertUser.run('usr-3', 'Bilal Hasanov', 'bilal@macar.az', hashPassword('macar-manager'), 'manager', '17533');
    insertUser.run('usr-4', 'Leyla Aliyeva', 'leyla@macar.az', hashPassword('macar-staff'), 'staff', null);
    insertUser.run('usr-5', 'Elvin Mammadov', 'elvin@macar.az', hashPassword('macar-staff'), 'staff', null);

    const insertSupplier = db.prepare(
      'INSERT INTO suppliers (id, name, contact_person, phone, email, category, lead_time_days) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    insertSupplier.run('sup-1', 'Caspian Prime Meats', 'Rashad Aliyev', '+994 50 211 4455', 'orders@caspianmeats.az', 'Meat & Poultry', 2);
    insertSupplier.run('sup-2', 'Absheron Organic Farms', 'Gunel Mammadova', '+994 55 344 8899', 'supply@absheronfarm.az', 'Fresh Produce', 1);
    insertSupplier.run('sup-3', 'Baku Dairy Collective', 'Farid Guliyev', '+994 70 822 1133', 'sales@bakudairy.az', 'Dairy & Butter', 2);
    insertSupplier.run('sup-4', 'Silk Road Gourmet Spices', 'Aysel Karimova', '+994 12 498 7700', 'import@silkroadspices.az', 'Spices & Specialty', 3);

    const insertIng = db.prepare(
      'INSERT INTO ingredients (id, name, category, quantity, unit, unit_cost, reorder_threshold, supplier_id, active, last_updated) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    insertIng.run('ing-1', 'Tender Lamb Shank', 'Meat', 18.5, 'kg', 14.5, 12.0, 'sup-1', 1, now);
    insertIng.run('ing-2', 'Prime Ribeye Beef', 'Meat', 8.5, 'kg', 22.0, 10.0, 'sup-1', 1, now); // Low stock
    insertIng.run('ing-3', 'Absheron Saffron', 'Spices', 42.0, 'g', 12.0, 50.0, 'sup-4', 1, now); // Low stock
    insertIng.run('ing-4', 'Basmati Long Grain Rice', 'Grains', 48.0, 'kg', 4.2, 20.0, 'sup-4', 1, now);
    insertIng.run('ing-5', 'Clarified Butter (Ghee)', 'Dairy', 15.0, 'kg', 11.0, 8.0, 'sup-3', 1, now);
    insertIng.run('ing-6', 'Buffalo Mozzarella', 'Dairy', 5.0, 'kg', 16.0, 6.0, 'sup-3', 1, now); // Low stock
    insertIng.run('ing-7', 'Zira Heirloom Tomatoes', 'Produce', 26.0, 'kg', 2.2, 15.0, 'sup-2', 1, now);
    insertIng.run('ing-8', 'Fresh Herb Bouquet (Coriander & Dill)', 'Produce', 11.0, 'kg', 3.5, 5.0, 'sup-2', 1, now);
    insertIng.run('ing-9', 'Extra Virgin Olive Oil', 'Pantry', 16.0, 'L', 15.0, 8.0, 'sup-4', 1, now);
    insertIng.run('ing-10', 'Traditional Tandoor Lavash', 'Bakery', 75.0, 'pcs', 0.4, 40.0, 'sup-2', 1, now);

    const insertMenu = db.prepare(
      'INSERT INTO menu_items (id, name, category, selling_price, description, is_available, owner_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    insertMenu.run(
      'menu-1',
      'Royal Shah Pilaf with Chestnuts',
      'Main Course',
      28.0,
      'Signature celebratory rice baked inside crispy lavash crust with saffron-infused lamb, apricots, and golden chestnuts.',
      1,
      'usr-3',
      now,
      now
    );
    insertMenu.run(
      'menu-2',
      'Charcoal-Grilled Prime Ribeye (300g)',
      'Main Course',
      38.0,
      'Dry-aged prime ribeye seared over organic coals, finished with rosemary garlic butter and roasted Zira tomatoes.',
      1,
      'usr-3',
      now,
      now
    );
    insertMenu.run(
      'menu-3',
      'Zira Tomato & Buffalo Mozzarella Salad',
      'Appetizer',
      14.5,
      'Sweet Zira tomatoes, buffalo mozzarella, cold-pressed Absheron olive oil, fresh purple basil, and pomegranate glaze.',
      1,
      'usr-2',
      now,
      now
    );
    insertMenu.run(
      'menu-4',
      'Traditional Clay-Pot Piti Soup',
      'Main Course',
      16.0,
      'Slow-simmered lamb tenderloin, yellow split peas, and saffron broth served with sumac and warm tandoor lavash.',
      1,
      'usr-2',
      now,
      now
    );

    const insertRecipe = db.prepare(
      'INSERT INTO recipe_ingredients (menu_item_id, ingredient_id, quantity, unit) VALUES (?, ?, ?, ?)'
    );
    // menu-1
    insertRecipe.run('menu-1', 'ing-1', 0.35, 'kg');
    insertRecipe.run('menu-1', 'ing-4', 0.25, 'kg');
    insertRecipe.run('menu-1', 'ing-3', 0.30, 'g');
    insertRecipe.run('menu-1', 'ing-5', 0.08, 'kg');
    insertRecipe.run('menu-1', 'ing-10', 2, 'pcs');
    // menu-2
    insertRecipe.run('menu-2', 'ing-2', 0.35, 'kg');
    insertRecipe.run('menu-2', 'ing-5', 0.04, 'kg');
    insertRecipe.run('menu-2', 'ing-7', 0.15, 'kg');
    insertRecipe.run('menu-2', 'ing-8', 0.03, 'kg');
    // menu-3
    insertRecipe.run('menu-3', 'ing-7', 0.25, 'kg');
    insertRecipe.run('menu-3', 'ing-6', 0.12, 'kg');
    insertRecipe.run('menu-3', 'ing-9', 0.03, 'L');
    insertRecipe.run('menu-3', 'ing-8', 0.02, 'kg');
    // menu-4
    insertRecipe.run('menu-4', 'ing-1', 0.25, 'kg');
    insertRecipe.run('menu-4', 'ing-3', 0.15, 'g');
    insertRecipe.run('menu-4', 'ing-7', 0.10, 'kg');
    insertRecipe.run('menu-4', 'ing-10', 1, 'pcs');

    const insertDelivery = db.prepare(
      'INSERT INTO deliveries (id, date, supplier_id, ingredient_id, quantity, unit, unit_cost, total_cost, invoice_number) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    insertDelivery.run('del-101', '2026-10-18T10:30:00Z', 'sup-1', 'ing-1', 20, 'kg', 14.5, 290.0, 'INV-CPM-8492');
    insertDelivery.run('del-102', '2026-10-19T08:15:00Z', 'sup-2', 'ing-7', 30, 'kg', 2.2, 66.0, 'INV-AOF-3101');

    const insertSale = db.prepare(
      'INSERT INTO sales (id, timestamp, staff_id, staff_name, total_revenue, total_food_cost, gross_profit) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    const insertSaleItem = db.prepare(
      'INSERT INTO sale_items (sale_id, menu_item_id, name, quantity, unit_price, food_cost) VALUES (?, ?, ?, ?, ?, ?)'
    );

    insertSale.run('sale-1', '2026-10-17T13:30:00Z', 'usr-4', 'Leyla Aliyeva', 155.5, 54.61, 100.89);
    insertSaleItem.run('sale-1', 'menu-1', 'Royal Shah Pilaf with Chestnuts', 4, 28.0, 11.41);
    insertSaleItem.run('sale-1', 'menu-3', 'Zira Tomato & Buffalo Mozzarella Salad', 3, 14.5, 2.99);

    insertSale.run('sale-2', '2026-10-18T19:45:00Z', 'usr-5', 'Elvin Mammadov', 238.0, 61.05, 176.95);
    insertSaleItem.run('sale-2', 'menu-2', 'Charcoal-Grilled Prime Ribeye (300g)', 5, 38.0, 8.58);
    insertSaleItem.run('sale-2', 'menu-4', 'Traditional Clay-Pot Piti Soup', 3, 16.0, 6.05);

    insertSale.run('sale-3', '2026-10-19T14:15:00Z', 'usr-4', 'Leyla Aliyeva', 340.0, 106.16, 233.84);
    insertSaleItem.run('sale-3', 'menu-1', 'Royal Shah Pilaf with Chestnuts', 6, 28.0, 11.41);
    insertSaleItem.run('sale-3', 'menu-2', 'Charcoal-Grilled Prime Ribeye (300g)', 3, 38.0, 8.58);
    insertSaleItem.run('sale-3', 'menu-3', 'Zira Tomato & Buffalo Mozzarella Salad', 4, 14.5, 2.99);

    insertSale.run('sale-4', '2026-10-20T12:00:00Z', 'usr-5', 'Elvin Mammadov', 120.0, 47.02, 72.98);
    insertSaleItem.run('sale-4', 'menu-1', 'Royal Shah Pilaf with Chestnuts', 2, 28.0, 11.41);
    insertSaleItem.run('sale-4', 'menu-4', 'Traditional Clay-Pot Piti Soup', 4, 16.0, 6.05);

    const insertShift = db.prepare(
      'INSERT INTO shifts (id, employee_id, employee_name, role, date, start_time, end_time, status, has_overlap_warning, overlap_warning_message) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    insertShift.run('sh-1', 'usr-4', 'Leyla Aliyeva', 'Head Waiter', '2026-10-20', '09:00', '16:00', 'confirmed', 0, null);
    insertShift.run('sh-2', 'usr-5', 'Elvin Mammadov', 'Line Chef', '2026-10-20', '15:00', '23:00', 'confirmed', 0, null);
    insertShift.run('sh-3', 'usr-4', 'Leyla Aliyeva', 'Evening Supervisor', '2026-10-21', '16:00', '23:30', 'scheduled', 0, null);
    insertShift.run('sh-4', 'usr-5', 'Elvin Mammadov', 'Prep Cook', '2026-10-21', '10:00', '17:00', 'scheduled', 0, null);

    const insertExpense = db.prepare(
      'INSERT INTO expenses (id, date, category, amount, description) VALUES (?, ?, ?, ?, ?)'
    );
    insertExpense.run('exp-1', '2026-10-01', 'Rent', 3200.0, 'Monthly commercial restaurant lease at Fountain Square');
    insertExpense.run('exp-2', '2026-10-05', 'Utilities', 460.0, 'Natural gas, electricity, and water utilities');
    insertExpense.run('exp-3', '2026-10-15', 'Staff Wages', 2200.0, 'Mid-month kitchen and floor team payroll');
    insertExpense.run('exp-4', '2026-10-18', 'Equipment Maintenance', 140.0, 'Espresso machine filter & refrigeration check');

    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function resetDatabase(db: DatabaseSync): void {
  db.exec(`
    PRAGMA foreign_keys = OFF;
    DELETE FROM alerts;
    DELETE FROM sale_items;
    DELETE FROM sales;
    DELETE FROM deliveries;
    DELETE FROM recipe_ingredients;
    DELETE FROM menu_items;
    DELETE FROM ingredients;
    DELETE FROM suppliers;
    DELETE FROM shifts;
    DELETE FROM expenses;
    DELETE FROM users;
    PRAGMA foreign_keys = ON;
  `);
  seedDatabase(db);
}
