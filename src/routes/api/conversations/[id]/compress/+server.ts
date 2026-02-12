import { json, error } from '@sveltejs/kit';
import { randomUUID } from 'crypto';
import { writeFileSync, mkdirSync } from 'fs';
import { resolve, join } from 'path';
import { getDb } from '$lib/server/db/index.js';
import { getSession } from '$lib/server/db/queries/sessions.js';
import { createCompression } from '$lib/server/db/queries/compressions.js';
import { readJsonlFile } from '$lib/server/parser/jsonl-reader.js';
import { parseEvent } from '$lib/server/parser/event-parser.js';
import { parseSession } from '$lib/server/parser/session-parser.js';
import { estimateTokens } from '$lib/utils/tokens.js';
import { extractSessionText } from '$lib/server/parser/content-extractor.js';
import type { ConversationEvent } from '$lib/types/index.js';
import type { RequestHandler } from './$types.js';

const COMPRESSED_DIR = resolve('ccm-data/compressed');

export const POST: RequestHandler = async ({ params, request }) => {
	const db = getDb();
	const session = getSession(db, params.id);

	if (!session) {
		throw error(404, 'Session not found');
	}

	const body = await request.json();
	const { messages, compressionType, notes } = body as {
		messages: { role: string; content: unknown; uuid: string; sessionId: string }[];
		compressionType: string;
		notes?: string;
	};

	if (!Array.isArray(messages) || messages.length === 0) {
		throw error(400, 'Must provide at least one message');
	}

	// Calculate original tokens
	const events: ConversationEvent[] = [];
	try {
		for await (const raw of readJsonlFile(session.file_path)) {
			events.push(parseEvent(raw));
		}
	} catch {
		// Use session token count as fallback
	}

	let originalTokens = session.total_tokens;
	if (events.length > 0) {
		const parsed = parseSession(events);
		const originalText = extractSessionText(parsed);
		originalTokens = estimateTokens(originalText);
	}

	// Calculate compressed tokens
	let compressedText = '';
	for (const msg of messages) {
		if (typeof msg.content === 'string') {
			compressedText += msg.content + '\n';
		} else if (Array.isArray(msg.content)) {
			for (const block of msg.content) {
				if (typeof block === 'object' && block !== null && 'type' in block) {
					const b = block as { type: string; text?: string };
					if (b.type === 'text' && b.text) compressedText += b.text + '\n';
				}
			}
		}
	}
	const compressedTokens = estimateTokens(compressedText);
	const compressionRatio = originalTokens > 0 ? (originalTokens - compressedTokens) / originalTokens : 0;

	// Write compressed JSONL
	mkdirSync(COMPRESSED_DIR, { recursive: true });
	const id = randomUUID();
	const outputPath = join(COMPRESSED_DIR, `${id}.jsonl`);
	const jsonlContent = messages.map(msg => JSON.stringify(msg)).join('\n');
	writeFileSync(outputPath, jsonlContent, 'utf-8');

	// Record in DB
	const compression = {
		id,
		session_id: session.id,
		compression_type: compressionType ?? 'manual',
		original_tokens: originalTokens,
		compressed_tokens: compressedTokens,
		compression_ratio: Math.round(compressionRatio * 100) / 100,
		output_path: outputPath,
		created_at: new Date().toISOString()
	};

	createCompression(db, compression);

	return json(compression, { status: 201 });
};
