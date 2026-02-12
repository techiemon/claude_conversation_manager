import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types.js';
import { getDb } from '$lib/server/db/index.js';
import { listTags, createTag } from '$lib/server/db/queries/tags.js';

export const GET: RequestHandler = async () => {
	const db = getDb();
	return json(listTags(db));
};

export const POST: RequestHandler = async ({ request }) => {
	const db = getDb();
	const body = await request.json();
	const { name, color } = body;

	if (!name || typeof name !== 'string' || name.trim().length === 0) {
		return json({ error: 'Tag name is required' }, { status: 400 });
	}

	try {
		const tag = createTag(db, name.trim(), color || undefined);
		return json(tag, { status: 201 });
	} catch (err: unknown) {
		const message = err instanceof Error ? err.message : 'Unknown error';
		if (message.includes('UNIQUE constraint')) {
			return json({ error: 'Tag with this name already exists' }, { status: 409 });
		}
		return json({ error: message }, { status: 500 });
	}
};
