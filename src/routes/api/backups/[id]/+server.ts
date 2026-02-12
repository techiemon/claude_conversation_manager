import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types.js';
import { getDb } from '$lib/server/db/index.js';
import { removeBackup, restoreBackup } from '$lib/server/services/backup-service.js';

export const DELETE: RequestHandler = async ({ params }) => {
	const db = getDb();
	const success = removeBackup(db, params.id);
	if (!success) {
		return json({ error: 'Backup not found' }, { status: 404 });
	}
	return json({ success: true });
};
