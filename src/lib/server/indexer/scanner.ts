import { readdirSync, statSync, existsSync } from 'fs';
import { join } from 'path';

export interface ProjectDir {
	/** Raw directory name, e.g. "-Users-john-Sites-project" */
	dirName: string;
	/** Full path to the project directory */
	fullPath: string;
}

export interface JsonlFile {
	sessionId: string;
	filePath: string;
	mtime: number;
}

/**
 * Scan a Claude projects root directory for project subdirectories.
 * Returns project dirs (excludes the bare "-" directory if present).
 */
export function scanProjectDirs(rootDir: string): ProjectDir[] {
	if (!existsSync(rootDir)) {
		console.warn(`[scanner] Source directory does not exist: ${rootDir}`);
		return [];
	}

	const entries = readdirSync(rootDir, { withFileTypes: true });
	const projects: ProjectDir[] = [];

	for (const entry of entries) {
		if (!entry.isDirectory()) continue;
		// Skip the bare "-" directory (global sessions)
		if (entry.name === '-') continue;

		projects.push({
			dirName: entry.name,
			fullPath: join(rootDir, entry.name)
		});
	}

	return projects;
}

/**
 * Scan a project directory for JSONL files at the top level only.
 * Skips subdirectories (which contain subagent sessions).
 */
export function scanJsonlFiles(projectDir: string): JsonlFile[] {
	if (!existsSync(projectDir)) return [];

	const entries = readdirSync(projectDir, { withFileTypes: true });
	const files: JsonlFile[] = [];

	for (const entry of entries) {
		if (!entry.isFile()) continue;
		if (!entry.name.endsWith('.jsonl')) continue;

		const filePath = join(projectDir, entry.name);
		const sessionId = entry.name.replace('.jsonl', '');

		try {
			const stat = statSync(filePath);
			files.push({
				sessionId,
				filePath,
				mtime: stat.mtimeMs
			});
		} catch {
			// Skip files we can't stat
		}
	}

	return files;
}
