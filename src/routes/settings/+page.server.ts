import type { PageServerLoad } from './$types.js';
import { getDb } from '$lib/server/db/index.js';
import { getAppSettings } from '$lib/server/services/settings-service.js';

export const load: PageServerLoad = async () => {
	const db = getDb();
	return {
		settings: getAppSettings(db)
	};
};
