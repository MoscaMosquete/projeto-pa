import Database from 'better-sqlite3';
import { readFileSync } from 'node:fs';
import type { Db } from '../src/db';

const schemaSql = readFileSync(new URL('../schema.sql', import.meta.url), 'utf8');

export function createTestDatabase(): Db {
  const db = new Database(':memory:');
  db.pragma('foreign_keys = ON');
  db.exec(schemaSql);

  return db;
}
