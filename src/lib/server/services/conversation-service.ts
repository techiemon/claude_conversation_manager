import type Database from 'better-sqlite3';
import type { Session, ConversationSession, ConversationMessage, ConversationEvent } from '$lib/types/index.js';
import { getSession, updateSession, softDeleteSession, hardDeleteSession } from '../db/queries/sessions.js';
import { readJsonlFile } from '../parser/jsonl-reader.js';
import { parseEvent } from '../parser/event-parser.js';
import { parseSession } from '../parser/session-parser.js';
import { deleteFtsContent } from '../db/queries/search.js';
import { existsSync, unlinkSync } from 'fs';

/**
 * Get a session with full parsed conversation data.
 * Supports pagination of messages for large conversations.
 */
export async function getConversationDetail(
	db: Database.Database,
	sessionId: string,
	offset = 0,
	limit = 50
): Promise<{
	session: Session;
	conversation: ConversationSession;
	messages: ConversationMessage[];
	totalMessages: number;
	hasMore: boolean;
} | null> {
	const session = getSession(db, sessionId);
	if (!session) return null;

	if (!existsSync(session.file_path)) {
		return null;
	}

	// Parse entire JSONL file
	const events: ConversationEvent[] = [];
	for await (const raw of readJsonlFile(session.file_path)) {
		events.push(parseEvent(raw));
	}

	const conversation = parseSession(events);
	const totalMessages = conversation.messages.length;
	const messages = conversation.messages.slice(offset, offset + limit);

	return {
		session,
		conversation: {
			...conversation,
			messages // Only include paginated subset
		},
		messages,
		totalMessages,
		hasMore: offset + limit < totalMessages
	};
}

/**
 * Get paginated messages for a session (for "load more").
 */
export async function getSessionMessages(
	db: Database.Database,
	sessionId: string,
	offset: number,
	limit: number
): Promise<{ messages: ConversationMessage[]; hasMore: boolean } | null> {
	const session = getSession(db, sessionId);
	if (!session || !existsSync(session.file_path)) return null;

	const events: ConversationEvent[] = [];
	for await (const raw of readJsonlFile(session.file_path)) {
		events.push(parseEvent(raw));
	}

	const conversation = parseSession(events);
	const messages = conversation.messages.slice(offset, offset + limit);

	return {
		messages,
		hasMore: offset + limit < conversation.messages.length
	};
}

/**
 * Soft delete a session (hide from UI, preserves JSONL file).
 */
export function softDelete(db: Database.Database, sessionId: string): void {
	softDeleteSession(db, sessionId);
}

/**
 * Hard delete a session (removes JSONL file and DB record).
 */
export function hardDelete(db: Database.Database, sessionId: string): boolean {
	const session = getSession(db, sessionId);
	if (!session) return false;

	// Remove FTS content
	deleteFtsContent(db, sessionId);

	// Remove JSONL file
	if (existsSync(session.file_path)) {
		try {
			unlinkSync(session.file_path);
		} catch (err) {
			console.error(`[conversation-service] Failed to delete file: ${session.file_path}`, err);
			return false;
		}
	}

	// Remove DB record
	hardDeleteSession(db, sessionId);
	return true;
}

/**
 * Star/unstar a session.
 */
export function toggleStar(db: Database.Database, sessionId: string): boolean {
	const session = getSession(db, sessionId);
	if (!session) return false;

	const newValue = session.is_starred ? 0 : 1;
	updateSession(db, sessionId, { is_starred: newValue } as Partial<Session>);
	return newValue === 1;
}
