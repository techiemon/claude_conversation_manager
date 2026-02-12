import type Database from 'better-sqlite3';
import type { Backup } from '$lib/types/index.js';

export function createBackup(db: Database.Database, backup: Backup): void {
	db.prepare(
		`INSERT INTO backups (id, name, session_count, total_size, backup_path, manifest)
		 VALUES (@id, @name, @session_count, @total_size, @backup_path, @manifest)`
	).run({
		id: backup.id,
		name: backup.name,
		session_count: backup.session_count ?? 0,
		total_size: backup.total_size ?? 0,
		backup_path: backup.backup_path,
		manifest: backup.manifest ?? null
	});
}

export function listBackups(db: Database.Database): Backup[] {
	return db
		.prepare('SELECT * FROM backups ORDER BY created_at DESC')
		.all() as Backup[];
}

export function getBackup(db: Database.Database, id: string): Backup | null {
	return (
		(db.prepare('SELECT * FROM backups WHERE id = ?').get(id) as Backup | undefined) ?? null
	);
}

export function deleteBackup(db: Database.Database, id: string): void {
	db.prepare('DELETE FROM backups WHERE id = ?').run(id);
}
