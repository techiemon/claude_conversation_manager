import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types.js';
import { getDb } from '$lib/server/db/index.js';
import { getAppSettings, updateAppSettings } from '$lib/server/services/settings-service.js';

export const GET: RequestHandler = async () => {
	const db = getDb();
	return json(getAppSettings(db));
};

export const PATCH: RequestHandler = async ({ request }) => {
	const db = getDb();
	const updates = await request.json();
	const settings = updateAppSettings(db, updates);
	return json(settings);
};
