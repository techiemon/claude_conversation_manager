import { getDb } from '$lib/server/db/index.js';
import { listSessions } from '$lib/server/db/queries/sessions.js';
import { listCombinations } from '$lib/server/db/queries/combinations.js';
import type { PageServerLoad } from './$types.js';

export const load: PageServerLoad = () => {
	const db = getDb();
	const result = listSessions(db, { limit: 500, isDeleted: false });
	const combinations = listCombinations(db);

	return {
		sessions: result.data,
		combinations
	};
};
