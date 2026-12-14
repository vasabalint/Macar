import { DatabaseSync } from 'node:sqlite';
import { hashPassword, isPasswordHash } from '../utils/passwords';

export function applySchema(db: DatabaseSync): void {
  db.exec(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('admin', 'manager', 'staff')),
      student_id TEXT
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

    CREATE TABLE IF NOT EXISTS suppliers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      contact_person TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT NOT NULL,
      category TEXT NOT NULL,
      lead_time_days INTEGER NOT NULL CHECK (lead_time_days >= 0)
    );

    CREATE TABLE IF NOT EXISTS ingredients (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      category TEXT NOT NULL,
      quantity REAL NOT NULL CHECK (quantity >= 0),
      unit TEXT NOT NULL CHECK (unit IN ('kg', 'g', 'L', 'ml', 'pcs')),
      unit_cost REAL NOT NULL CHECK (unit_cost >= 0),
      reorder_threshold REAL NOT NULL CHECK (reorder_threshold >= 0),
      supplier_id TEXT NOT NULL REFERENCES suppliers(id) ON DELETE RESTRICT,
      active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
      last_updated TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS menu_items (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL CHECK (category IN ('Main Course', 'Appetizer', 'Dessert', 'Beverage')),
      selling_price REAL NOT NULL CHECK (selling_price >= 0),
      description TEXT NOT NULL DEFAULT '',
      is_available INTEGER NOT NULL DEFAULT 1 CHECK (is_available IN (0, 1)),
      owner_id TEXT NOT NULL REFERENCES users(id),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE (owner_id, name COLLATE NOCASE)
    );

    CREATE TABLE IF NOT EXISTS recipe_ingredients (
      menu_item_id TEXT NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
      ingredient_id TEXT NOT NULL REFERENCES ingredients(id) ON DELETE RESTRICT,
      quantity REAL NOT NULL CHECK (quantity > 0),
      unit TEXT NOT NULL,
      PRIMARY KEY (menu_item_id, ingredient_id)
    );

    CREATE TABLE IF NOT EXISTS deliveries (
      id TEXT PRIMARY KEY,
      date TEXT NOT NULL,
      supplier_id TEXT NOT NULL REFERENCES suppliers(id) ON DELETE RESTRICT,
      ingredient_id TEXT NOT NULL REFERENCES ingredients(id) ON DELETE RESTRICT,
      quantity REAL NOT NULL CHECK (quantity > 0),
      unit TEXT NOT NULL,
      unit_cost REAL NOT NULL CHECK (unit_cost >= 0),
      total_cost REAL NOT NULL CHECK (total_cost >= 0),
      invoice_number TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sales (
      id TEXT PRIMARY KEY,
      timestamp TEXT NOT NULL,
      staff_id TEXT REFERENCES users(id),
      staff_name TEXT NOT NULL,
      total_revenue REAL NOT NULL CHECK (total_revenue >= 0),
      total_food_cost REAL NOT NULL CHECK (total_food_cost >= 0),
      gross_profit REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sale_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sale_id TEXT NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
      menu_item_id TEXT NOT NULL REFERENCES menu_items(id) ON DELETE RESTRICT,
      name TEXT NOT NULL,
      quantity INTEGER NOT NULL CHECK (quantity > 0),
      unit_price REAL NOT NULL CHECK (unit_price >= 0),
      food_cost REAL NOT NULL CHECK (food_cost >= 0)
    );

    CREATE TABLE IF NOT EXISTS shifts (
      id TEXT PRIMARY KEY,
      employee_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      employee_name TEXT NOT NULL,
      role TEXT NOT NULL,
      date TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('scheduled', 'confirmed', 'completed')),
      has_overlap_warning INTEGER NOT NULL DEFAULT 0 CHECK (has_overlap_warning IN (0, 1)),
      overlap_warning_message TEXT
    );

    CREATE TABLE IF NOT EXISTS expenses (
      id TEXT PRIMARY KEY,
      date TEXT NOT NULL,
      category TEXT NOT NULL CHECK (category IN ('Rent', 'Utilities', 'Staff Wages', 'Equipment Maintenance', 'Marketing', 'Miscellaneous')),
      amount REAL NOT NULL CHECK (amount > 0),
      description TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS alerts (
      id TEXT PRIMARY KEY,
      category TEXT NOT NULL CHECK (category IN ('SYSTEM', 'BUSINESS', 'AI')),
      metric_name TEXT NOT NULL,
      measured_value TEXT NOT NULL,
      threshold_value TEXT NOT NULL,
      severity TEXT NOT NULL CHECK (severity IN ('ALERT', 'WARNING', 'INFO')),
      alert_type TEXT NOT NULL,
      message TEXT NOT NULL,
      rule_matched TEXT NOT NULL,
      reason TEXT NOT NULL,
      response_steps TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('sent', 'mock_delivered', 'failed')),
      detail TEXT,
      timestamp TEXT NOT NULL
    );
  `);
  upgradeLegacyUsers(db);
}

/** Databases created before sessions existed: hash plain-text passwords and drop the fixed API tokens. */
function upgradeLegacyUsers(db: DatabaseSync): void {
  const columns = db.prepare('PRAGMA table_info(users)').all() as Array<{ name: string }>;
  if (columns.some((column) => column.name === 'api_token')) {
    db.exec('UPDATE users SET api_token = NULL');
  }
  const users = db.prepare('SELECT id, password FROM users').all() as Array<{ id: string; password: string }>;
  const update = db.prepare('UPDATE users SET password = ? WHERE id = ?');
  for (const user of users) {
    if (!isPasswordHash(user.password)) update.run(hashPassword(user.password), user.id);
  }
}
