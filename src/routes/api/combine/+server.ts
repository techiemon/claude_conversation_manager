import { json, error } from '@sveltejs/kit';
import { randomUUID } from 'crypto';
import { writeFileSync, mkdirSync } from 'fs';
import { resolve, join } from 'path';
import { getDb } from '$lib/server/db/index.js';
import { getSession } from '$lib/server/db/queries/sessions.js';
import { createCombination } from '$lib/server/db/queries/combinations.js';
import { readJsonlFile } from '$lib/server/parser/jsonl-reader.js';
import { parseEvent } from '$lib/server/parser/event-parser.js';
import { parseSession } from '$lib/server/parser/session-parser.js';
import { estimateTokens } from '$lib/utils/tokens.js';
import { extractText } from '$lib/server/parser/content-extractor.js';
import type { ConversationEvent, ConversationMessage } from '$lib/types/index.js';
import type { RequestHandler } from './$types.js';

const COMBINED_DIR = resolve('ccm-data/combined');

export const POST: RequestHandler = async ({ request }) => {
	const body = await request.json();
	const { name, description, sessionIds, messages: messageUuids } = body as {
		name: string;
		description?: string;
		sessionIds: string[];
		messages?: string[];
	};

	if (!name || !Array.isArray(sessionIds) || sessionIds.length < 2) {
		throw error(400, 'Must provide name and at least 2 session IDs');
	}

	const db = getDb();

	// Parse all sessions and collect messages by UUID
	const allMessages = new Map<string, ConversationMessage>();
	const sessionOrder: ConversationMessage[] = [];

	for (const sid of sessionIds) {
		const session = getSession(db, sid);
		if (!session) {
			throw error(404, `Session not found: ${sid}`);
		}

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
			allMessages.set(msg.uuid, msg);
			sessionOrder.push(msg);
		}
	}

	// Order messages: use provided UUID order, or default to session order
	let orderedMessages: ConversationMessage[];
	if (messageUuids && messageUuids.length > 0) {
		orderedMessages = [];
		for (const uuid of messageUuids) {
			const msg = allMessages.get(uuid);
			if (msg) orderedMessages.push(msg);
		}
	} else {
		orderedMessages = sessionOrder;
	}

	// Calculate tokens
	let totalText = '';
	for (const msg of orderedMessages) {
		totalText += extractText(msg) + '\n';
	}
	const totalTokens = estimateTokens(totalText);

	// Write combined JSONL
	mkdirSync(COMBINED_DIR, { recursive: true });
	const id = randomUUID();
	const outputPath = join(COMBINED_DIR, `${id}.jsonl`);
	const jsonlContent = orderedMessages.map(msg => JSON.stringify({
		role: msg.role,
		content: msg.content,
		uuid: msg.uuid,
		sessionId: msg.sessionId
	})).join('\n');
	writeFileSync(outputPath, jsonlContent, 'utf-8');

	// Record in DB
	const combination = {
		id,
		name,
		description: description ?? null,
		source_session_ids: JSON.stringify(sessionIds),
		output_path: outputPath,
		created_at: new Date().toISOString(),
		total_tokens: totalTokens
	};

	createCombination(db, combination);

	return json(combination, { status: 201 });
};
