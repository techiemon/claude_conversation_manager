import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types.js';
import { getDb } from '$lib/server/db/index.js';
import { deleteTag } from '$lib/server/db/queries/tags.js';

export const DELETE: RequestHandler = async ({ params }) => {
	const db = getDb();
	const id = parseInt(params.id, 10);

	if (isNaN(id)) {
		return json({ error: 'Invalid tag ID' }, { status: 400 });
	}

	deleteTag(db, id);
	return json({ success: true });
};
