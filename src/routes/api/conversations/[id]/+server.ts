import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types.js';
import { getDb } from '$lib/server/db/index.js';
import { getSession, softDeleteSession, hardDeleteSession, updateSession } from '$lib/server/db/queries/sessions.js';

export const DELETE: RequestHandler = async ({ params, url }) => {
	const db = getDb();
	const session = getSession(db, params.id);

	if (!session) {
		throw error(404, 'Session not found');
	}

	const hard = url.searchParams.get('hard') === 'true';

	if (hard) {
		hardDeleteSession(db, params.id);
	} else {
		softDeleteSession(db, params.id);
	}

	return json({ success: true });
};

export const PATCH: RequestHandler = async ({ params, request }) => {
	const db = getDb();
	const session = getSession(db, params.id);

	if (!session) {
		throw error(404, 'Session not found');
	}

	const body = await request.json();
	const allowed: Record<string, unknown> = {};

	if ('label' in body) allowed.label = body.label;
	if ('notes' in body) allowed.notes = body.notes;
	if ('is_starred' in body) allowed.is_starred = body.is_starred ? 1 : 0;

	if (Object.keys(allowed).length === 0) {
		return json({ error: 'No valid fields to update' }, { status: 400 });
	}

	updateSession(db, params.id, allowed);
	const updated = getSession(db, params.id);
	return json(updated);
};
