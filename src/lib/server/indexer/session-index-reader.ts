import { readFileSync, existsSync } from 'fs';
import type { SessionsIndex, SessionIndexEntry } from '$lib/types/index.js';

/**
 * Read sessions-index.json from a Claude project directory.
 * Returns entries array, or empty array if file is missing/invalid.
 */
export function readSessionsIndex(projectDir: string): SessionIndexEntry[] {
	const indexPath = `${projectDir}/sessions-index.json`;

	if (!existsSync(indexPath)) {
		return [];
	}

	try {
		const content = readFileSync(indexPath, 'utf-8');
		const index: SessionsIndex = JSON.parse(content);

		if (!index.entries || !Array.isArray(index.entries)) {
			console.warn(`[session-index-reader] Invalid sessions-index.json at ${indexPath}`);
			return [];
		}

		return index.entries;
	} catch (err) {
		console.warn(`[session-index-reader] Failed to read ${indexPath}:`, err);
		return [];
	}
}
