import Database from 'better-sqlite3';
import { mkdirSync } from 'fs';
import { join, resolve } from 'path';
import { runMigrations } from './migrations/runner.js';

let db: Database.Database | null = null;

const DB_DIR = resolve('ccm-data');
const DB_PATH = join(DB_DIR, 'ccm.db');

export function getDb(): Database.Database {
	if (db) return db;

	// Ensure data directory exists
	mkdirSync(DB_DIR, { recursive: true });

	db = new Database(DB_PATH);

	// Configure pragmas
	db.pragma('journal_mode = WAL');
	db.pragma('foreign_keys = ON');
	db.pragma('busy_timeout = 5000');

	// Run migrations
	runMigrations(db);

	return db;
}
