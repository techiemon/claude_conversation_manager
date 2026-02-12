import type {
	ConversationEvent,
	UserEvent,
	AssistantEvent,
	FileHistoryEvent,
	SummaryEvent,
	UnknownEvent,
	ContentBlock
} from '$lib/types/index.js';

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Check if user message content contains a tool result rather than a real user prompt.
 */
function isToolResultContent(content: unknown): boolean {
	if (typeof content === 'string') return false;
	if (!Array.isArray(content)) return false;
	return content.some(
		(block) => isRecord(block) && (block.type === 'tool_result' || 'toolUseResult' in block)
	);
}

function parseUserEvent(raw: Record<string, unknown>): UserEvent {
	const message = raw.message as UserEvent['message'];
	const event: UserEvent = {
		type: 'user',
		uuid: raw.uuid as string,
		parentUuid: (raw.parentUuid as string) ?? null,
		sessionId: raw.sessionId as string,
		isSidechain: (raw.isSidechain as boolean) ?? false,
		version: raw.version as string | undefined,
		userType: raw.userType as string | undefined,
		cwd: raw.cwd as string | undefined,
		gitBranch: raw.gitBranch as string | undefined,
		message
	};
	if (raw.isCompactSummary) event.isCompactSummary = true;
	if (raw.isMeta) event.isMeta = true;
	return event;
}

function parseAssistantEvent(raw: Record<string, unknown>): AssistantEvent {
	const message = raw.message as AssistantEvent['message'];
	const event: AssistantEvent = {
		type: 'assistant',
		uuid: raw.uuid as string,
		parentUuid: (raw.parentUuid as string) ?? null,
		sessionId: raw.sessionId as string,
		isSidechain: (raw.isSidechain as boolean) ?? false,
		version: raw.version as string | undefined,
		slug: raw.slug as string | undefined,
		message
	};
	if (raw.isCompactSummary) event.isCompactSummary = true;
	if (raw.isMeta) event.isMeta = true;
	return event;
}

function parseFileHistoryEvent(raw: Record<string, unknown>): FileHistoryEvent {
	return {
		type: 'file-history-snapshot',
		messageId: raw.messageId as string,
		snapshot: raw.snapshot as FileHistoryEvent['snapshot'],
		isSnapshotUpdate: (raw.isSnapshotUpdate as boolean) ?? false,
		uuid: raw.uuid as string | undefined,
		parentUuid: (raw.parentUuid as string) ?? null,
		sessionId: raw.sessionId as string | undefined
	};
}

function parseSummaryEvent(raw: Record<string, unknown>): SummaryEvent {
	return {
		type: 'summary',
		uuid: raw.uuid as string,
		parentUuid: (raw.parentUuid as string) ?? null,
		sessionId: raw.sessionId as string,
		isSidechain: (raw.isSidechain as boolean) ?? false,
		version: raw.version as string | undefined,
		summary: raw.summary as string
	};
}

/**
 * Parse a raw JSON object from a JSONL line into a typed ConversationEvent.
 * Unknown event types are preserved as UnknownEvent.
 */
export function parseEvent(raw: unknown): ConversationEvent {
	if (!isRecord(raw)) {
		return { type: 'unknown', raw } as unknown as UnknownEvent;
	}

	const eventType = raw.type as string;

	switch (eventType) {
		case 'user':
			return parseUserEvent(raw);
		case 'assistant':
			return parseAssistantEvent(raw);
		case 'file-history-snapshot':
			return parseFileHistoryEvent(raw);
		case 'summary':
			return parseSummaryEvent(raw);
		default:
			return raw as UnknownEvent;
	}
}

/**
 * Determine if a UserEvent is actually a tool result (not a real user prompt).
 */
export function isToolResultEvent(event: UserEvent): boolean {
	return isToolResultContent(event.message.content);
}

/**
 * Narrow content to ContentBlock array, wrapping strings.
 */
export function normalizeContent(content: string | ContentBlock[]): ContentBlock[] {
	if (typeof content === 'string') {
		return [{ type: 'text', text: content }];
	}
	return content;
}
