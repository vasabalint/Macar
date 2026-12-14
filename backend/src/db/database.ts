import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { applySchema } from './schema';
import { seedDatabase } from './seed';

export function createDatabase(dbPath?: string): DatabaseSync {
  const targetPath = dbPath || process.env.SQLITE_DB_PATH || path.resolve(__dirname, '..', '..', 'data', 'macar.sqlite');

  if (targetPath !== ':memory:') {
    const dir = path.dirname(targetPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  const db = new DatabaseSync(targetPath);
  if (targetPath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
  }
  applySchema(db);
  seedDatabase(db);
  return db;
}
