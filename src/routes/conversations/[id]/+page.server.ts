import { error } from '@sveltejs/kit';
import { getDb } from '$lib/server/db/index.js';
import { getSession } from '$lib/server/db/queries/sessions.js';
import { getSessionTags } from '$lib/server/db/queries/tags.js';
import { readJsonlFile } from '$lib/server/parser/jsonl-reader.js';
import { parseEvent } from '$lib/server/parser/event-parser.js';
import { parseSession } from '$lib/server/parser/session-parser.js';
import type { ConversationEvent, ConversationMessage } from '$lib/types/index.js';
import type { PageServerLoad } from './$types.js';

const INITIAL_MESSAGE_LIMIT = 50;

export const load: PageServerLoad = async ({ params }) => {
	const db = getDb();
	const session = getSession(db, params.id);

	if (!session) {
		throw error(404, 'Session not found');
	}

	const tags = getSessionTags(db, session.id);

	// Parse the JSONL file to get conversation messages
	const events: ConversationEvent[] = [];
	try {
		for await (const raw of readJsonlFile(session.file_path)) {
			events.push(parseEvent(raw));
		}
	} catch (err) {
		console.error(`Failed to read JSONL file: ${session.file_path}`, err);
		// Return session with empty messages on file read error
		return {
			session,
			tags,
			messages: [] as ConversationMessage[],
			totalMessages: 0,
			hasMore: false
		};
	}

	const parsed = parseSession(events);
	const totalMessages = parsed.messages.length;
	const messages = parsed.messages.slice(0, INITIAL_MESSAGE_LIMIT);

	return {
		session,
		tags,
		messages,
		metadata: parsed.metadata,
		tokens: parsed.tokens,
		totalMessages,
		hasMore: totalMessages > INITIAL_MESSAGE_LIMIT
	};
};
