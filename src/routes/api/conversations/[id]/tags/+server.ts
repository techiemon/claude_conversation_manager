import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types.js';
import { getDb } from '$lib/server/db/index.js';
import { addTagToSession, removeTagFromSession, getSessionTags } from '$lib/server/db/queries/tags.js';

export const POST: RequestHandler = async ({ params, request }) => {
	const db = getDb();
	const body = await request.json();
	const { tagId } = body;

	if (!tagId || typeof tagId !== 'number') {
		return json({ error: 'tagId is required and must be a number' }, { status: 400 });
	}

	addTagToSession(db, params.id, tagId);
	const tags = getSessionTags(db, params.id);
	return json(tags);
};

export const DELETE: RequestHandler = async ({ params, request }) => {
	const db = getDb();
	const body = await request.json();
	const { tagId } = body;

	if (!tagId || typeof tagId !== 'number') {
		return json({ error: 'tagId is required and must be a number' }, { status: 400 });
	}

	removeTagFromSession(db, params.id, tagId);
	const tags = getSessionTags(db, params.id);
	return json(tags);
};
