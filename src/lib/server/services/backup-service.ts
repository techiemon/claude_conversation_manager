import type Database from 'better-sqlite3';
import { mkdirSync, copyFileSync, existsSync, readdirSync, statSync, rmSync } from 'fs';
import { join, resolve } from 'path';
import { randomUUID } from 'crypto';
import type { Backup, Session } from '$lib/types/index.js';
import { listSessions } from '../db/queries/sessions.js';
import { createBackup, listBackups, getBackup, deleteBackup } from '../db/queries/backups.js';

const BACKUP_DIR = resolve('ccm-data/backups');

/**
 * Create a backup of all JSONL files currently in the DB.
 */
export function createFullBackup(
	db: Database.Database,
	name?: string
): Backup {
	const id = randomUUID();
	const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
	const backupName = name || `backup-${timestamp}`;
	const backupPath = join(BACKUP_DIR, id);

	mkdirSync(backupPath, { recursive: true });

	// Get all active sessions
	const result = listSessions(db, { limit: 10000, isDeleted: false });
	const sessions = result.data;

	let totalSize = 0;
	const manifest: { sessionId: string; filePath: string; backupFile: string }[] = [];

	for (const session of sessions) {
		if (!existsSync(session.file_path)) continue;

		const backupFile = `${session.id}.jsonl`;
		const destPath = join(backupPath, backupFile);

		try {
			copyFileSync(session.file_path, destPath);
			const stat = statSync(destPath);
			totalSize += stat.size;
			manifest.push({
				sessionId: session.id,
				filePath: session.file_path,
				backupFile
			});
		} catch (err) {
			console.warn(`[backup] Failed to backup ${session.file_path}:`, err);
		}
	}

	const backup: Backup = {
		id,
		name: backupName,
		session_count: manifest.length,
		total_size: totalSize,
		backup_path: backupPath,
		manifest: JSON.stringify(manifest),
		created_at: new Date().toISOString()
	};

	createBackup(db, backup);
	return backup;
}

/**
 * Restore sessions from a backup.
 */
export function restoreBackup(
	db: Database.Database,
	backupId: string
): { restored: number; errors: number } {
	const backup = getBackup(db, backupId);
	if (!backup) throw new Error('Backup not found');

	const manifest = JSON.parse(backup.manifest || '[]') as {
		sessionId: string;
		filePath: string;
		backupFile: string;
	}[];

	let restored = 0;
	let errors = 0;

	for (const entry of manifest) {
		const sourcePath = join(backup.backup_path, entry.backupFile);
		if (!existsSync(sourcePath)) {
			errors++;
			continue;
		}

		try {
			// Ensure the target directory exists
			const targetDir = entry.filePath.substring(0, entry.filePath.lastIndexOf('/'));
			mkdirSync(targetDir, { recursive: true });
			copyFileSync(sourcePath, entry.filePath);
			restored++;
		} catch (err) {
			console.warn(`[backup] Failed to restore ${entry.filePath}:`, err);
			errors++;
		}
	}

	return { restored, errors };
}

/**
 * Delete a backup and its files.
 */
export function removeBackup(db: Database.Database, backupId: string): boolean {
	const backup = getBackup(db, backupId);
	if (!backup) return false;

	try {
		if (existsSync(backup.backup_path)) {
			rmSync(backup.backup_path, { recursive: true });
		}
		deleteBackup(db, backupId);
		return true;
	} catch (err) {
		console.error(`[backup] Failed to remove backup:`, err);
		return false;
	}
}

/**
 * Get all backups.
 */
export function getBackups(db: Database.Database): Backup[] {
	return listBackups(db);
}
