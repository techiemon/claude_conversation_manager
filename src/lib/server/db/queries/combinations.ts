import type Database from 'better-sqlite3';
import type { Combination } from '$lib/types/index.js';

export function createCombination(db: Database.Database, combination: Combination): void {
	db.prepare(
		`INSERT INTO combinations (id, name, description, source_session_ids, output_path, total_tokens)
		 VALUES (@id, @name, @description, @source_session_ids, @output_path, @total_tokens)`
	).run({
		id: combination.id,
		name: combination.name,
		description: combination.description ?? null,
		source_session_ids: combination.source_session_ids,
		output_path: combination.output_path,
		total_tokens: combination.total_tokens ?? 0
	});
}

export function listCombinations(db: Database.Database): Combination[] {
	return db
		.prepare('SELECT * FROM combinations ORDER BY created_at DESC')
		.all() as Combination[];
}

export function getCombination(db: Database.Database, id: string): Combination | null {
	return (
		(db.prepare('SELECT * FROM combinations WHERE id = ?').get(id) as Combination | undefined) ??
		null
	);
}
