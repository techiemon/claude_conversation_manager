import { getDb } from '$lib/server/db/index.js';
import { listSessions } from '$lib/server/db/queries/sessions.js';
import type { PageServerLoad } from './$types.js';

export const load: PageServerLoad = ({ url }) => {
	const db = getDb();

	const page = parseInt(url.searchParams.get('page') ?? '1', 10) || 1;
	const sort = url.searchParams.get('sort') ?? 'modified_at';
	const order = (url.searchParams.get('order') ?? 'desc') as 'asc' | 'desc';
	const project = url.searchParams.get('project') ?? undefined;
	const search = url.searchParams.get('search') ?? undefined;

	const result = listSessions(db, {
		page,
		limit: 50,
		sort,
		order,
		project,
		search,
		isDeleted: false
	});

	return {
		sessions: result.data,
		total: result.total,
		page: result.page,
		limit: result.limit
	};
};
