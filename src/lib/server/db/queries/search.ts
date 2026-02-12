import type Database from 'better-sqlite3';
import type { SearchResult } from '$lib/types/index.js';

interface SearchOpts {
	project?: string;
	dateFrom?: string;
	dateTo?: string;
	tags?: number[];
	limit?: number;
	offset?: number;
}

export function searchSessions(
	db: Database.Database,
	query: string,
	opts: SearchOpts = {}
): SearchResult[] {
	const limit = opts.limit ?? 50;
	const offset = opts.offset ?? 0;

	const conditions: string[] = ['sessions_fts MATCH @query'];
	const params: Record<string, unknown> = { query, limit, offset };

	if (opts.project) {
		conditions.push('s.project_path = @project');
		params.project = opts.project;
	}

	if (opts.dateFrom) {
		conditions.push('s.created_at >= @dateFrom');
		params.dateFrom = opts.dateFrom;
	}

	if (opts.dateTo) {
		conditions.push('s.created_at <= @dateTo');
		params.dateTo = opts.dateTo;
	}

	let joinClause = '';
	if (opts.tags && opts.tags.length > 0) {
		joinClause = 'JOIN session_tags st ON s.id = st.session_id';
		conditions.push(`st.tag_id IN (${opts.tags.map((_, i) => `@tag${i}`).join(', ')})`);
		opts.tags.forEach((tag, i) => {
			params[`tag${i}`] = tag;
		});
	}

	const where = conditions.join(' AND ');

	const rows = db
		.prepare(
			`SELECT s.*, snippet(sessions_fts, 1, '<mark>', '</mark>', '...', 64) as snippet,
			        rank
			 FROM sessions_fts
			 JOIN sessions s ON sessions_fts.session_id = s.id
			 ${joinClause}
			 WHERE ${where} AND s.is_deleted = 0
			 ORDER BY rank
			 LIMIT @limit OFFSET @offset`
		)
		.all(params) as SearchResult[];

	return rows;
}

export function insertFtsContent(
	db: Database.Database,
	sessionId: string,
	content: string
): void {
	// Delete existing entry first to avoid duplicates
	db.prepare('DELETE FROM sessions_fts WHERE session_id = ?').run(sessionId);
	db.prepare('INSERT INTO sessions_fts (session_id, content) VALUES (?, ?)').run(
		sessionId,
		content
	);
}

export function insertFtsBatch(
	db: Database.Database,
	entries: { sessionId: string; content: string }[]
): void {
	const runBatch = db.transaction(() => {
		const deleteStmt = db.prepare('DELETE FROM sessions_fts WHERE session_id = ?');
		const insertStmt = db.prepare(
			'INSERT INTO sessions_fts (session_id, content) VALUES (?, ?)'
		);

		for (const entry of entries) {
			deleteStmt.run(entry.sessionId);
			insertStmt.run(entry.sessionId, entry.content);
		}
	});
	runBatch();
}

export function deleteFtsContent(db: Database.Database, sessionId: string): void {
	db.prepare('DELETE FROM sessions_fts WHERE session_id = ?').run(sessionId);
}
