import { getDb } from '$lib/server/db/index.js';
import { getBackups } from '$lib/server/services/backup-service.js';
import type { PageServerLoad } from './$types.js';

export const load: PageServerLoad = async () => {
	const db = getDb();
	return {
		backups: getBackups(db)
	};
};
