import type Database from 'better-sqlite3';
import type { Tag } from '$lib/types/index.js';

export function listTags(db: Database.Database): Tag[] {
	return db.prepare('SELECT * FROM tags ORDER BY name').all() as Tag[];
}

export function createTag(db: Database.Database, name: string, color?: string): Tag {
	const params: Record<string, string> = { name };
	let sql = 'INSERT INTO tags (name';
	let values = 'VALUES (@name';

	if (color) {
		sql += ', color';
		values += ', @color';
		params.color = color;
	}

	sql += ') ' + values + ') RETURNING *';

	return db.prepare(sql).get(params) as Tag;
}

export function deleteTag(db: Database.Database, id: number): void {
	db.prepare('DELETE FROM tags WHERE id = ?').run(id);
}

export function addTagToSession(
	db: Database.Database,
	sessionId: string,
	tagId: number
): void {
	db.prepare(
		'INSERT OR IGNORE INTO session_tags (session_id, tag_id) VALUES (?, ?)'
	).run(sessionId, tagId);
}

export function removeTagFromSession(
	db: Database.Database,
	sessionId: string,
	tagId: number
): void {
	db.prepare('DELETE FROM session_tags WHERE session_id = ? AND tag_id = ?').run(
		sessionId,
		tagId
	);
}

export function getSessionTags(db: Database.Database, sessionId: string): Tag[] {
	return db
		.prepare(
			`SELECT t.* FROM tags t
			 JOIN session_tags st ON t.id = st.tag_id
			 WHERE st.session_id = ?
			 ORDER BY t.name`
		)
		.all(sessionId) as Tag[];
}

export function getTagSessions(db: Database.Database, tagId: number): string[] {
	const rows = db
		.prepare('SELECT session_id FROM session_tags WHERE tag_id = ?')
		.all(tagId) as { session_id: string }[];
	return rows.map((r) => r.session_id);
}

export function bulkAddTag(
	db: Database.Database,
	sessionIds: string[],
	tagId: number
): void {
	const runBatch = db.transaction(() => {
		const stmt = db.prepare(
			'INSERT OR IGNORE INTO session_tags (session_id, tag_id) VALUES (?, ?)'
		);
		for (const sessionId of sessionIds) {
			stmt.run(sessionId, tagId);
		}
	});
	runBatch();
}
