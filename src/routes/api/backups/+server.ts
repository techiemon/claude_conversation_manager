import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types.js';
import { getDb } from '$lib/server/db/index.js';
import { createFullBackup, getBackups } from '$lib/server/services/backup-service.js';

export const GET: RequestHandler = async () => {
	const db = getDb();
	return json(getBackups(db));
};

export const POST: RequestHandler = async ({ request }) => {
	const db = getDb();
	const body = await request.json().catch(() => ({}));
	const name = body.name || undefined;

	try {
		const backup = createFullBackup(db, name);
		return json(backup, { status: 201 });
	} catch (err) {
		return json(
			{ error: err instanceof Error ? err.message : 'Backup failed' },
			{ status: 500 }
		);
	}
};
