import { json, error } from '@sveltejs/kit';
import { getDb } from '$lib/server/db/index.js';
import { getSession } from '$lib/server/db/queries/sessions.js';
import { readJsonlFile } from '$lib/server/parser/jsonl-reader.js';
import { parseEvent } from '$lib/server/parser/event-parser.js';
import { parseSession } from '$lib/server/parser/session-parser.js';
import type { ConversationEvent } from '$lib/types/index.js';
import type { RequestHandler } from './$types.js';

export const GET: RequestHandler = async ({ params, url }) => {
	const db = getDb();
	const session = getSession(db, params.id);

	if (!session) {
		throw error(404, 'Session not found');
	}

	const offset = parseInt(url.searchParams.get('offset') ?? '0', 10) || 0;
	const limit = parseInt(url.searchParams.get('limit') ?? '50', 10) || 50;

	const events: ConversationEvent[] = [];
	try {
		for await (const raw of readJsonlFile(session.file_path)) {
			events.push(parseEvent(raw));
		}
	} catch (err) {
		console.error(`Failed to read JSONL file: ${session.file_path}`, err);
		return json({ messages: [], hasMore: false });
	}

	const parsed = parseSession(events);
	const totalMessages = parsed.messages.length;
	const messages = parsed.messages.slice(offset, offset + limit);
	const hasMore = offset + limit < totalMessages;

	return json({ messages, hasMore });
};
