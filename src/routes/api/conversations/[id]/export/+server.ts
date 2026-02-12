import { json, error } from '@sveltejs/kit';
import { getDb } from '$lib/server/db/index.js';
import { getSession } from '$lib/server/db/queries/sessions.js';
import { readJsonlFile } from '$lib/server/parser/jsonl-reader.js';
import { parseEvent } from '$lib/server/parser/event-parser.js';
import { parseSession } from '$lib/server/parser/session-parser.js';
import { exportSession } from '$lib/server/services/export-service.js';
import type { ConversationEvent, ExportFormat } from '$lib/types/index.js';
import type { RequestHandler } from './$types.js';

const VALID_FORMATS = new Set<ExportFormat>([
	'compact_summary',
	'condensed_jsonl',
	'memory_file',
	'clipboard'
]);

export const GET: RequestHandler = async ({ params, url }) => {
	const db = getDb();
	const session = getSession(db, params.id);

	if (!session) {
		throw error(404, 'Session not found');
	}

	const format = url.searchParams.get('format') as ExportFormat;
	if (!format || !VALID_FORMATS.has(format)) {
		throw error(400, `Invalid format. Must be one of: ${[...VALID_FORMATS].join(', ')}`);
	}

	const events: ConversationEvent[] = [];
	try {
		for await (const raw of readJsonlFile(session.file_path)) {
			events.push(parseEvent(raw));
		}
	} catch (err) {
		console.error(`Failed to read JSONL file: ${session.file_path}`, err);
		throw error(500, 'Failed to read conversation file');
	}

	const conversation = parseSession(events);
	const result = await exportSession(session, conversation, format);

	if (format === 'clipboard') {
		return json({ content: result.content, filename: result.filename });
	}

	return new Response(result.content, {
		headers: {
			'Content-Type': result.mimeType,
			'Content-Disposition': `attachment; filename="${result.filename}"`
		}
	});
};
