import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types.js';
import { getDb } from '$lib/server/db/index.js';
import { restoreBackup } from '$lib/server/services/backup-service.js';

export const POST: RequestHandler = async ({ params }) => {
	const db = getDb();

	try {
		const result = restoreBackup(db, params.id);
		return json(result);
	} catch (err) {
		return json(
			{ error: err instanceof Error ? err.message : 'Restore failed' },
			{ status: 500 }
		);
	}
};
