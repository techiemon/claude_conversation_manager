import { getDb } from '$lib/server/db/index.js';
import { getProjectList, getStats } from '$lib/server/db/queries/sessions.js';
import { listTags } from '$lib/server/db/queries/tags.js';

export function load() {
	const db = getDb();
	return {
		projects: getProjectList(db),
		stats: getStats(db),
		tags: listTags(db)
	};
}
