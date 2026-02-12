import type Database from 'better-sqlite3';
import type { AppSettings } from '$lib/types/index.js';
import { getSetting, setSetting, getAllSettings } from '../db/queries/settings.js';

export function getAppSettings(db: Database.Database): AppSettings {
	const raw = getAllSettings(db);

	return {
		source_dirs: JSON.parse(raw.source_dirs || '["~/.claude/projects"]'),
		dark_mode: raw.dark_mode !== 'false',
		auto_index_interval: parseInt(raw.auto_index_interval || '300', 10),
		anthropic_api_key: raw.anthropic_api_key || ''
	};
}

export function updateAppSettings(
	db: Database.Database,
	updates: Partial<AppSettings>
): AppSettings {
	if (updates.source_dirs !== undefined) {
		setSetting(db, 'source_dirs', JSON.stringify(updates.source_dirs));
	}
	if (updates.dark_mode !== undefined) {
		setSetting(db, 'dark_mode', String(updates.dark_mode));
	}
	if (updates.auto_index_interval !== undefined) {
		setSetting(db, 'auto_index_interval', String(updates.auto_index_interval));
	}
	if (updates.anthropic_api_key !== undefined) {
		setSetting(db, 'anthropic_api_key', updates.anthropic_api_key);
	}

	return getAppSettings(db);
}
