import { getDb } from '$lib/server/db/index.js';
import { searchSessions } from '$lib/server/db/queries/search.js';
import { getProjectList } from '$lib/server/db/queries/sessions.js';
import { listTags } from '$lib/server/db/queries/tags.js';
import type { PageServerLoad } from './$types.js';

export const load: PageServerLoad = ({ url }) => {
	const db = getDb();
	const query = url.searchParams.get('q') ?? '';
	const project = url.searchParams.get('project') || undefined;
	const dateFrom = url.searchParams.get('from') || undefined;
	const dateTo = url.searchParams.get('to') || undefined;
	const tagsParam = url.searchParams.get('tags');
	const tags = tagsParam ? tagsParam.split(',').map(Number) : undefined;

	const results = query
		? searchSessions(db, query, { project, dateFrom, dateTo, tags, limit: 50 })
		: [];

	return {
		query,
		results,
		projects: getProjectList(db),
		tags: listTags(db),
		filters: { project, dateFrom, dateTo, tags }
	};
};
