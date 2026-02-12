import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types.js';
import { getDb } from '$lib/server/db/index.js';
import { getSessionRevisions } from '$lib/server/services/revision-service.js';

export const GET: RequestHandler = async ({ params }) => {
	const db = getDb();
	const revisions = getSessionRevisions(db, params.id);
	return json(revisions);
};
