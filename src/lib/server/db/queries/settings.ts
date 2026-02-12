import type Database from 'better-sqlite3';

const DEFAULT_SETTINGS: Record<string, string> = {
	source_dirs: '["~/.claude/projects"]',
	dark_mode: 'true',
	auto_index_interval: '300'
};

export function getSetting(db: Database.Database, key: string): string | null {
	const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key) as
		| { value: string }
		| undefined;
	return row?.value ?? DEFAULT_SETTINGS[key] ?? null;
}

export function setSetting(db: Database.Database, key: string, value: string): void {
	db.prepare(
		'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
	).run(key, value);
}

export function getAllSettings(db: Database.Database): Record<string, string> {
	const rows = db.prepare('SELECT key, value FROM settings').all() as {
		key: string;
		value: string;
	}[];

	const settings = { ...DEFAULT_SETTINGS };
	for (const row of rows) {
		settings[row.key] = row.value;
	}
	return settings;
}
