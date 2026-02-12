import type Database from 'better-sqlite3';
import type { Revision } from '$lib/types/index.js';

export function createRevision(
	db: Database.Database,
	sessionId: string,
	operation: string,
	before: unknown,
	after: unknown
): void {
	db.prepare(
		`INSERT INTO revisions (session_id, operation, before_snapshot, after_snapshot)
		 VALUES (?, ?, ?, ?)`
	).run(
		sessionId,
		operation,
		before != null ? JSON.stringify(before) : null,
		after != null ? JSON.stringify(after) : null
	);
}

export function getRevisions(db: Database.Database, sessionId: string): Revision[] {
	return db
		.prepare('SELECT * FROM revisions WHERE session_id = ? ORDER BY created_at DESC')
		.all(sessionId) as Revision[];
}

export function getRevision(db: Database.Database, id: number): Revision | null {
	return (
		(db.prepare('SELECT * FROM revisions WHERE id = ?').get(id) as Revision | undefined) ?? null
	);
}
