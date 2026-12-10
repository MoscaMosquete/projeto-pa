import { readFileSync } from 'node:fs';
import { openDatabase, resolveDatabaseFile } from '../db';

const schemaSql = readFileSync(new URL('../../schema.sql', import.meta.url), 'utf8');
const databaseFile = resolveDatabaseFile();

const db = openDatabase(databaseFile);

try {
  db.exec(`
    DROP TABLE IF EXISTS registrations;
    DROP TABLE IF EXISTS activities;
    DROP TABLE IF EXISTS students;
  `);
  db.exec(schemaSql);
  console.log(`Banco recriado em ${databaseFile}`);
} finally {
  db.close();
}
