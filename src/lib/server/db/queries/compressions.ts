import type Database from 'better-sqlite3';
import type { Compression } from '$lib/types/index.js';

export function createCompression(db: Database.Database, compression: Compression): void {
	db.prepare(
		`INSERT INTO compressions (id, session_id, compression_type, original_tokens, compressed_tokens, compression_ratio, output_path)
		 VALUES (@id, @session_id, @compression_type, @original_tokens, @compressed_tokens, @compression_ratio, @output_path)`
	).run({
		id: compression.id,
		session_id: compression.session_id,
		compression_type: compression.compression_type,
		original_tokens: compression.original_tokens ?? 0,
		compressed_tokens: compression.compressed_tokens ?? 0,
		compression_ratio: compression.compression_ratio ?? 0,
		output_path: compression.output_path
	});
}

export function getCompressions(db: Database.Database, sessionId: string): Compression[] {
	return db
		.prepare('SELECT * FROM compressions WHERE session_id = ? ORDER BY created_at DESC')
		.all(sessionId) as Compression[];
}

export function getCompression(db: Database.Database, id: string): Compression | null {
	return (
		(db.prepare('SELECT * FROM compressions WHERE id = ?').get(id) as Compression | undefined) ??
		null
	);
}
