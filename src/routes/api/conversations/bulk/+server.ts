import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types.js';
import { getDb } from '$lib/server/db/index.js';
import { softDeleteSession, updateSession } from '$lib/server/db/queries/sessions.js';
import { bulkAddTag } from '$lib/server/db/queries/tags.js';

export const POST: RequestHandler = async ({ request }) => {
	const db = getDb();
	const body = await request.json();
	const { action, sessionIds, tagId } = body;

	if (!action || !Array.isArray(sessionIds) || sessionIds.length === 0) {
		return json({ error: 'action and sessionIds are required' }, { status: 400 });
	}

	switch (action) {
		case 'delete': {
			const deleteBatch = db.transaction(() => {
				for (const id of sessionIds) {
					softDeleteSession(db, id);
				}
			});
			deleteBatch();
			return json({ success: true, affected: sessionIds.length });
		}

		case 'tag': {
			if (!tagId || typeof tagId !== 'number') {
				return json({ error: 'tagId is required for tag action' }, { status: 400 });
			}
			bulkAddTag(db, sessionIds, tagId);
			return json({ success: true, affected: sessionIds.length });
		}

		case 'star': {
			const starBatch = db.transaction(() => {
				for (const id of sessionIds) {
					updateSession(db, id, { is_starred: 1 });
				}
			});
			starBatch();
			return json({ success: true, affected: sessionIds.length });
		}

		default:
			return json({ error: `Unknown action: ${action}` }, { status: 400 });
	}
};
