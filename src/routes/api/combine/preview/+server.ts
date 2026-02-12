import { json, error } from '@sveltejs/kit';
import { getDb } from '$lib/server/db/index.js';
import { getSession } from '$lib/server/db/queries/sessions.js';
import { readJsonlFile } from '$lib/server/parser/jsonl-reader.js';
import { parseEvent } from '$lib/server/parser/event-parser.js';
import { parseSession } from '$lib/server/parser/session-parser.js';
import type { ConversationEvent, ConversationMessage, Session } from '$lib/types/index.js';
import type { RequestHandler } from './$types.js';

export const POST: RequestHandler = async ({ request }) => {
	const body = await request.json();
	const sessionIds: string[] = body.sessionIds;

	if (!Array.isArray(sessionIds) || sessionIds.length < 2) {
		throw error(400, 'Must provide at least 2 session IDs');
	}

	const db = getDb();
	const sessions: Session[] = [];
	const allMessages: (ConversationMessage & { _sourceIndex: number })[] = [];

	for (let i = 0; i < sessionIds.length; i++) {
		const session = getSession(db, sessionIds[i]);
		if (!session) {
			throw error(404, `Session not found: ${sessionIds[i]}`);
		}
		sessions.push(session);

		const events: ConversationEvent[] = [];
		try {
			for await (const raw of readJsonlFile(session.file_path)) {
				events.push(parseEvent(raw));
			}
		} catch (err) {
			console.error(`Failed to read JSONL file: ${session.file_path}`, err);
			continue;
		}

		const parsed = parseSession(events);
		for (const msg of parsed.messages) {
			allMessages.push({ ...msg, _sourceIndex: i });
		}
	}

	// Sort by timestamp if available, otherwise keep interleaved by session order
	allMessages.sort((a, b) => {
		const ta = a.timestamp ?? '';
		const tb = b.timestamp ?? '';
		if (ta && tb) return ta.localeCompare(tb);
		if (ta) return -1;
		if (tb) return 1;
		return 0;
	});

	// Strip the internal _sourceIndex before returning, but include source session index
	const messages = allMessages.map(({ _sourceIndex, ...msg }) => ({
		...msg,
		sourceSessionIndex: _sourceIndex
	}));

	return json({ messages, sessions });
};
