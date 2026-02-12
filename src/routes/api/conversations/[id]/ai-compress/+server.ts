import { json, error } from '@sveltejs/kit';
import { getDb } from '$lib/server/db/index.js';
import { getSession } from '$lib/server/db/queries/sessions.js';
import type { RequestHandler } from './$types.js';

export const POST: RequestHandler = async ({ params, request }) => {
	const db = getDb();
	const session = getSession(db, params.id);

	if (!session) {
		throw error(404, 'Session not found');
	}

	const body = await request.json();
	const { level } = body as { level: 'light' | 'medium' | 'heavy' };

	if (!level || !['light', 'medium', 'heavy'].includes(level)) {
		throw error(400, 'Invalid compression level. Must be light, medium, or heavy.');
	}

	// Stub: AI compression requires an Anthropic API key
	return json(
		{
			error: 'ai_compression_not_configured',
			message:
				'AI compression requires an Anthropic API key. Configure it in Settings to enable AI-powered compression.',
			level,
			sessionId: session.id
		},
		{ status: 501 }
	);
};
