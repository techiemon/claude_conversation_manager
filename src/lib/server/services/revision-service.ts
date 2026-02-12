import type Database from 'better-sqlite3';
import type { Revision } from '$lib/types/index.js';
import { createRevision, getRevisions, getRevision } from '../db/queries/revisions.js';

/**
 * Record a revision for a session operation.
 */
export function recordRevision(
	db: Database.Database,
	sessionId: string,
	operation: string,
	beforeSnapshot: unknown,
	afterSnapshot: unknown
): void {
	createRevision(db, sessionId, operation, beforeSnapshot, afterSnapshot);
}

/**
 * Get revision history for a session.
 */
export function getSessionRevisions(db: Database.Database, sessionId: string): Revision[] {
	return getRevisions(db, sessionId);
}

/**
 * Get a specific revision.
 */
export function getRevisionDetail(db: Database.Database, id: number): Revision | null {
	return getRevision(db, id);
}
