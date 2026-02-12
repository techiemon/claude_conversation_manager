import type Database from 'better-sqlite3';
import { homedir } from 'os';
import { resolve } from 'path';
import type { Session } from '$lib/types/index.js';
import { decodeProjectPath } from '$lib/utils/path.js';
import { readSessionsIndex } from './session-index-reader.js';
import { scanProjectDirs, scanJsonlFiles } from './scanner.js';
import { buildFtsBatch } from './fts-builder.js';
import { upsertSessionBatch } from '../db/queries/sessions.js';
import { getSession } from '../db/queries/sessions.js';
import { getSetting } from '../db/queries/settings.js';

export interface IndexProgress {
	phase: string;
	current: number;
	total: number;
	message: string;
}

export type ProgressCallback = (progress: IndexProgress) => void;

function resolveSourceDir(dir: string): string {
	if (dir.startsWith('~')) {
		return resolve(homedir(), dir.slice(2));
	}
	return resolve(dir);
}

/**
 * Full index: scan all source directories, read sessions-index.json for metadata,
 * then parse JSONL files for FTS content.
 */
export async function fullIndex(
	db: Database.Database,
	onProgress?: ProgressCallback
): Promise<{ indexed: number; ftsIndexed: number }> {
	const sourceDirsRaw = getSetting(db, 'source_dirs');
	const sourceDirs: string[] = sourceDirsRaw ? JSON.parse(sourceDirsRaw) : ['~/.claude/projects'];

	let totalIndexed = 0;
	let totalFts = 0;
	const sessionsForFts: { sessionId: string; filePath: string }[] = [];

	for (const sourceDir of sourceDirs) {
		const resolvedDir = resolveSourceDir(sourceDir);
		const projectDirs = scanProjectDirs(resolvedDir);

		onProgress?.({
			phase: 'scanning',
			current: 0,
			total: projectDirs.length,
			message: `Found ${projectDirs.length} project directories`
		});

		for (let i = 0; i < projectDirs.length; i++) {
			const project = projectDirs[i];
			const projectPath = project.dirName.startsWith('-')
				? decodeProjectPath(project.dirName)
				: project.dirName;

			onProgress?.({
				phase: 'indexing',
				current: i + 1,
				total: projectDirs.length,
				message: `Indexing ${projectPath}`
			});

			// Fast path: read sessions-index.json
			const indexEntries = readSessionsIndex(project.fullPath);

			if (indexEntries.length > 0) {
				// Use pre-computed metadata from sessions-index.json
				const sessionRecords: (Partial<Session> & { id: string })[] = indexEntries.map(
					(entry) => ({
						id: entry.sessionId,
						project_path: entry.projectPath || projectPath,
						project_dir: project.dirName,
						file_path: entry.fullPath,
						file_mtime: entry.fileMtime,
						summary: entry.summary || null,
						first_prompt: entry.firstPrompt || null,
						message_count: entry.messageCount,
						git_branch: entry.gitBranch || null,
						created_at: entry.created,
						modified_at: entry.modified,
						is_sidechain: entry.isSidechain ? 1 : 0,
						is_deleted: 0,
						indexed_at: new Date().toISOString(),
						total_tokens: 0,
						input_tokens: 0,
						output_tokens: 0,
						duration_seconds: 0
					})
				);

				upsertSessionBatch(db, sessionRecords);
				totalIndexed += sessionRecords.length;

				// Queue for FTS
				for (const entry of indexEntries) {
					sessionsForFts.push({
						sessionId: entry.sessionId,
						filePath: entry.fullPath
					});
				}
			} else {
				// Fallback: scan JSONL files directly
				const jsonlFiles = scanJsonlFiles(project.fullPath);

				const sessionRecords: (Partial<Session> & { id: string })[] = jsonlFiles.map(
					(file) => ({
						id: file.sessionId,
						project_path: projectPath,
						project_dir: project.dirName,
						file_path: file.filePath,
						file_mtime: file.mtime,
						created_at: new Date(file.mtime).toISOString(),
						modified_at: new Date(file.mtime).toISOString(),
						is_deleted: 0,
						is_sidechain: 0,
						message_count: 0,
						total_tokens: 0,
						input_tokens: 0,
						output_tokens: 0,
						duration_seconds: 0,
						indexed_at: new Date().toISOString()
					})
				);

				if (sessionRecords.length > 0) {
					upsertSessionBatch(db, sessionRecords);
					totalIndexed += sessionRecords.length;

					for (const file of jsonlFiles) {
						sessionsForFts.push({
							sessionId: file.sessionId,
							filePath: file.filePath
						});
					}
				}
			}
		}
	}

	// Phase 2: Build FTS index
	onProgress?.({
		phase: 'fts',
		current: 0,
		total: sessionsForFts.length,
		message: `Building full-text search index for ${sessionsForFts.length} sessions...`
	});

	totalFts = await buildFtsBatch(db, sessionsForFts);

	onProgress?.({
		phase: 'complete',
		current: totalIndexed,
		total: totalIndexed,
		message: `Indexed ${totalIndexed} sessions, ${totalFts} with FTS`
	});

	return { indexed: totalIndexed, ftsIndexed: totalFts };
}

/**
 * Incremental index: only process new/modified files since last index.
 */
export async function incrementalIndex(
	db: Database.Database,
	onProgress?: ProgressCallback
): Promise<{ indexed: number; ftsIndexed: number }> {
	const sourceDirsRaw = getSetting(db, 'source_dirs');
	const sourceDirs: string[] = sourceDirsRaw ? JSON.parse(sourceDirsRaw) : ['~/.claude/projects'];

	let totalIndexed = 0;
	let totalFts = 0;
	const sessionsForFts: { sessionId: string; filePath: string }[] = [];

	for (const sourceDir of sourceDirs) {
		const resolvedDir = resolveSourceDir(sourceDir);
		const projectDirs = scanProjectDirs(resolvedDir);

		for (const project of projectDirs) {
			const projectPath = project.dirName.startsWith('-')
				? decodeProjectPath(project.dirName)
				: project.dirName;

			const indexEntries = readSessionsIndex(project.fullPath);

			if (indexEntries.length > 0) {
				const newOrUpdated = indexEntries.filter((entry) => {
					const existing = getSession(db, entry.sessionId);
					if (!existing) return true;
					return existing.file_mtime !== null && entry.fileMtime > existing.file_mtime;
				});

				if (newOrUpdated.length > 0) {
					const sessionRecords: (Partial<Session> & { id: string })[] = newOrUpdated.map(
						(entry) => ({
							id: entry.sessionId,
							project_path: entry.projectPath || projectPath,
							project_dir: project.dirName,
							file_path: entry.fullPath,
							file_mtime: entry.fileMtime,
							summary: entry.summary || null,
							first_prompt: entry.firstPrompt || null,
							message_count: entry.messageCount,
							git_branch: entry.gitBranch || null,
							created_at: entry.created,
							modified_at: entry.modified,
							is_sidechain: entry.isSidechain ? 1 : 0,
							is_deleted: 0,
							indexed_at: new Date().toISOString(),
							total_tokens: 0,
							input_tokens: 0,
							output_tokens: 0,
							duration_seconds: 0
						})
					);

					upsertSessionBatch(db, sessionRecords);
					totalIndexed += sessionRecords.length;

					for (const entry of newOrUpdated) {
						sessionsForFts.push({
							sessionId: entry.sessionId,
							filePath: entry.fullPath
						});
					}
				}
			} else {
				const jsonlFiles = scanJsonlFiles(project.fullPath);

				for (const file of jsonlFiles) {
					const existing = getSession(db, file.sessionId);
					if (existing && existing.file_mtime !== null && file.mtime <= existing.file_mtime) {
						continue;
					}

					upsertSessionBatch(db, [
						{
							id: file.sessionId,
							project_path: projectPath,
							project_dir: project.dirName,
							file_path: file.filePath,
							file_mtime: file.mtime,
							created_at: new Date(file.mtime).toISOString(),
							modified_at: new Date(file.mtime).toISOString(),
							is_deleted: 0,
							is_sidechain: 0,
							message_count: 0,
							total_tokens: 0,
							input_tokens: 0,
							output_tokens: 0,
							duration_seconds: 0,
							indexed_at: new Date().toISOString()
						}
					]);
					totalIndexed++;

					sessionsForFts.push({
						sessionId: file.sessionId,
						filePath: file.filePath
					});
				}
			}
		}
	}

	if (sessionsForFts.length > 0) {
		totalFts = await buildFtsBatch(db, sessionsForFts);
	}

	onProgress?.({
		phase: 'complete',
		current: totalIndexed,
		total: totalIndexed,
		message: `Incremental: indexed ${totalIndexed} new/updated sessions`
	});

	return { indexed: totalIndexed, ftsIndexed: totalFts };
}
