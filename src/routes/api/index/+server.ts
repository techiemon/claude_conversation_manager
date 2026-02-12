import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types.js';
import { getDb } from '$lib/server/db/index.js';
import { fullIndex, incrementalIndex } from '$lib/server/indexer/indexer.js';

let indexingInProgress = false;
let lastIndexResult: { indexed: number; ftsIndexed: number; timestamp: string } | null = null;

export const POST: RequestHandler = async ({ url }) => {
	if (indexingInProgress) {
		return json({ status: 'already_running' }, { status: 409 });
	}

	const mode = url.searchParams.get('mode') || 'full';

	indexingInProgress = true;
	try {
		const db = getDb();
		const result =
			mode === 'incremental' ? await incrementalIndex(db) : await fullIndex(db);

		lastIndexResult = {
			...result,
			timestamp: new Date().toISOString()
		};

		return json({ status: 'complete', ...lastIndexResult });
	} catch (err) {
		console.error('[api/index] Indexing failed:', err);
		return json(
			{ status: 'error', message: err instanceof Error ? err.message : 'Unknown error' },
			{ status: 500 }
		);
	} finally {
		indexingInProgress = false;
	}
};

export const GET: RequestHandler = async () => {
	return json({
		indexing: indexingInProgress,
		lastResult: lastIndexResult
	});
};
