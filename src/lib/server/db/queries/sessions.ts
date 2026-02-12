import type Database from 'better-sqlite3';
import type { Session, PaginatedResult } from '$lib/types/index.js';

interface ListSessionsOpts {
	page?: number;
	limit?: number;
	sort?: string;
	order?: 'asc' | 'desc';
	project?: string;
	search?: string;
	isDeleted?: boolean;
}

const ALLOWED_SORT_COLUMNS = new Set([
	'created_at',
	'modified_at',
	'message_count',
	'total_tokens',
	'duration_seconds',
	'project_path',
	'model'
]);

export function listSessions(
	db: Database.Database,
	opts: ListSessionsOpts = {}
): PaginatedResult<Session> {
	const page = opts.page ?? 1;
	const limit = opts.limit ?? 50;
	const sort = ALLOWED_SORT_COLUMNS.has(opts.sort ?? '') ? opts.sort! : 'modified_at';
	const order = opts.order === 'asc' ? 'ASC' : 'DESC';
	const offset = (page - 1) * limit;

	const conditions: string[] = [];
	const params: Record<string, unknown> = {};

	conditions.push('is_deleted = @isDeleted');
	params.isDeleted = opts.isDeleted ? 1 : 0;

	if (opts.project) {
		conditions.push('project_path = @project');
		params.project = opts.project;
	}

	if (opts.search) {
		conditions.push('(summary LIKE @search OR first_prompt LIKE @search OR label LIKE @search)');
		params.search = `%${opts.search}%`;
	}

	const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

	const countRow = db
		.prepare(`SELECT COUNT(*) as total FROM sessions ${where}`)
		.get(params) as { total: number };

	const rows = db
		.prepare(`SELECT * FROM sessions ${where} ORDER BY ${sort} ${order} LIMIT @limit OFFSET @offset`)
		.all({ ...params, limit, offset }) as Session[];

	return {
		data: rows,
		total: countRow.total,
		page,
		limit
	};
}

export function getSession(db: Database.Database, id: string): Session | null {
	return (db.prepare('SELECT * FROM sessions WHERE id = ?').get(id) as Session | undefined) ?? null;
}

export function upsertSession(db: Database.Database, session: Partial<Session> & { id: string }): void {
	const existing = getSession(db, session.id);

	if (existing) {
		const fields: string[] = [];
		const params: Record<string, unknown> = { id: session.id };

		for (const [key, value] of Object.entries(session)) {
			if (key === 'id') continue;
			fields.push(`${key} = @${key}`);
			params[key] = value;
		}

		if (fields.length === 0) return;

		db.prepare(`UPDATE sessions SET ${fields.join(', ')} WHERE id = @id`).run(params);
	} else {
		const keys = Object.keys(session);
		const placeholders = keys.map((k) => `@${k}`);
		db.prepare(
			`INSERT INTO sessions (${keys.join(', ')}) VALUES (${placeholders.join(', ')})`
		).run(session as Record<string, unknown>);
	}
}

export function upsertSessionBatch(
	db: Database.Database,
	sessions: (Partial<Session> & { id: string })[]
): void {
	const runBatch = db.transaction(() => {
		for (const session of sessions) {
			upsertSession(db, session);
		}
	});
	runBatch();
}

export function updateSession(
	db: Database.Database,
	id: string,
	updates: Partial<Session>
): void {
	const fields: string[] = [];
	const params: Record<string, unknown> = { id };

	for (const [key, value] of Object.entries(updates)) {
		if (key === 'id') continue;
		fields.push(`${key} = @${key}`);
		params[key] = value;
	}

	if (fields.length === 0) return;

	db.prepare(`UPDATE sessions SET ${fields.join(', ')} WHERE id = @id`).run(params);
}

export function softDeleteSession(db: Database.Database, id: string): void {
	db.prepare('UPDATE sessions SET is_deleted = 1 WHERE id = ?').run(id);
}

export function hardDeleteSession(db: Database.Database, id: string): void {
	db.prepare('DELETE FROM sessions WHERE id = ?').run(id);
}

export function getSessionsByProject(db: Database.Database, projectPath: string): Session[] {
	return db
		.prepare('SELECT * FROM sessions WHERE project_path = ? AND is_deleted = 0 ORDER BY modified_at DESC')
		.all(projectPath) as Session[];
}

export function getProjectList(
	db: Database.Database
): { project_path: string; count: number }[] {
	return db
		.prepare(
			`SELECT project_path, COUNT(*) as count
			 FROM sessions
			 WHERE is_deleted = 0
			 GROUP BY project_path
			 ORDER BY count DESC`
		)
		.all() as { project_path: string; count: number }[];
}

export function getStats(
	db: Database.Database
): { total: number; byProject: Record<string, number>; totalTokens: number } {
	const totalRow = db
		.prepare('SELECT COUNT(*) as total FROM sessions WHERE is_deleted = 0')
		.get() as { total: number };

	const tokensRow = db
		.prepare('SELECT COALESCE(SUM(total_tokens), 0) as totalTokens FROM sessions WHERE is_deleted = 0')
		.get() as { totalTokens: number };

	const projectRows = db
		.prepare(
			`SELECT project_path, COUNT(*) as count
			 FROM sessions
			 WHERE is_deleted = 0
			 GROUP BY project_path`
		)
		.all() as { project_path: string; count: number }[];

	const byProject: Record<string, number> = {};
	for (const row of projectRows) {
		byProject[row.project_path] = row.count;
	}

	return {
		total: totalRow.total,
		byProject,
		totalTokens: tokensRow.totalTokens
	};
}
