import type Database from 'better-sqlite3';
import { readJsonlFile } from '../parser/jsonl-reader.js';
import { parseEvent } from '../parser/event-parser.js';
import { parseSession } from '../parser/session-parser.js';
import { extractSessionText } from '../parser/content-extractor.js';
import { insertFtsBatch } from '../db/queries/search.js';
import type { ConversationEvent } from '$lib/types/index.js';

const BATCH_SIZE = 100;

interface FtsEntry {
	sessionId: string;
	content: string;
}

/**
 * Build FTS content for a single JSONL file.
 * Returns the extracted text, or null if parsing fails.
 */
export async function buildFtsForSession(filePath: string): Promise<string | null> {
	try {
		const events: ConversationEvent[] = [];
		for await (const raw of readJsonlFile(filePath)) {
			events.push(parseEvent(raw));
		}

		const session = parseSession(events);
		if (session.messages.length === 0) return null;

		const text = extractSessionText(session);
		// Limit FTS content to avoid enormous entries
		return text.slice(0, 100_000);
	} catch (err) {
		console.warn(`[fts-builder] Failed to build FTS for ${filePath}:`, err);
		return null;
	}
}

/**
 * Build FTS content for multiple sessions, writing in batches.
 */
export async function buildFtsBatch(
	db: Database.Database,
	sessions: { sessionId: string; filePath: string }[]
): Promise<number> {
	let indexed = 0;
	let batch: FtsEntry[] = [];

	for (const { sessionId, filePath } of sessions) {
		const content = await buildFtsForSession(filePath);
		if (content) {
			batch.push({ sessionId, content });
			indexed++;
		}

		if (batch.length >= BATCH_SIZE) {
			insertFtsBatch(db, batch);
			batch = [];
		}
	}

	// Flush remaining
	if (batch.length > 0) {
		insertFtsBatch(db, batch);
	}

	return indexed;
}
