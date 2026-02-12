import { error } from '@sveltejs/kit';
import { getDb } from '$lib/server/db/index.js';
import { getSession } from '$lib/server/db/queries/sessions.js';
import { getCompressions } from '$lib/server/db/queries/compressions.js';
import { readJsonlFile } from '$lib/server/parser/jsonl-reader.js';
import { parseEvent } from '$lib/server/parser/event-parser.js';
import { parseSession } from '$lib/server/parser/session-parser.js';
import type { ConversationEvent } from '$lib/types/index.js';
import type { PageServerLoad } from './$types.js';

export const load: PageServerLoad = async ({ params }) => {
	const db = getDb();
	const session = getSession(db, params.id);

	if (!session) {
		throw error(404, 'Session not found');
	}

	const events: ConversationEvent[] = [];
	try {
		for await (const raw of readJsonlFile(session.file_path)) {
			events.push(parseEvent(raw));
		}
	} catch (err) {
		console.error(`Failed to read JSONL file: ${session.file_path}`, err);
		return {
			session,
			messages: [],
			compressions: []
		};
	}

	const parsed = parseSession(events);
	const compressions = getCompressions(db, session.id);

	return {
		session,
		messages: parsed.messages,
		compressions
	};
};
