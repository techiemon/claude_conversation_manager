import type {
	ConversationEvent,
	ConversationSession,
	ConversationMessage,
	ConversationTurn,
	SessionMetadata,
	SessionTokens,
	UserEvent,
	AssistantEvent,
	TokenUsage
} from '$lib/types/index.js';
import { isToolResultEvent, normalizeContent } from './event-parser.js';

function eventToMessage(event: UserEvent | AssistantEvent): ConversationMessage {
	const msg: ConversationMessage = {
		role: event.type === 'user' ? 'user' : 'assistant',
		content: event.message.content,
		uuid: event.uuid,
		parentUuid: event.parentUuid,
		sessionId: event.sessionId
	};

	if (event.isCompactSummary) msg.isCompactSummary = true;
	if (event.isMeta) msg.isMeta = true;

	if (event.type === 'user') {
		if (isToolResultEvent(event)) {
			msg.isToolResult = true;
		}
	}

	if (event.type === 'assistant') {
		const am = event.message;
		if (am.model) msg.model = am.model;
		if (am.usage) msg.usage = am.usage;
	}

	return msg;
}

/**
 * Order events by parentUuid chain. Falls back to original line order.
 */
function orderEvents(events: (UserEvent | AssistantEvent)[]): (UserEvent | AssistantEvent)[] {
	if (events.length <= 1) return events;

	const byUuid = new Map<string, UserEvent | AssistantEvent>();
	const childOf = new Map<string | null, (UserEvent | AssistantEvent)[]>();

	for (const ev of events) {
		byUuid.set(ev.uuid, ev);
		const parent = ev.parentUuid ?? null;
		if (!childOf.has(parent)) childOf.set(parent, []);
		childOf.get(parent)!.push(ev);
	}

	// Find roots (parentUuid is null or points to non-existent uuid)
	const roots = events.filter((ev) => !ev.parentUuid || !byUuid.has(ev.parentUuid));

	if (roots.length === 0) {
		// Cycle or broken chain — return in original order
		return events;
	}

	const ordered: (UserEvent | AssistantEvent)[] = [];
	const visited = new Set<string>();

	function walk(uuid: string) {
		if (visited.has(uuid)) return;
		visited.add(uuid);
		const ev = byUuid.get(uuid);
		if (ev) ordered.push(ev);
		const children = childOf.get(uuid) ?? [];
		for (const child of children) {
			walk(child.uuid);
		}
	}

	for (const root of roots) {
		walk(root.uuid);
	}

	// Append any events missed by the walk (broken chains)
	for (const ev of events) {
		if (!visited.has(ev.uuid)) {
			ordered.push(ev);
		}
	}

	return ordered;
}

function buildTurns(messages: ConversationMessage[]): ConversationTurn[] {
	const turns: ConversationTurn[] = [];
	let i = 0;

	while (i < messages.length) {
		const msg = messages[i];

		if (msg.role === 'user' && !msg.isToolResult) {
			const turn: ConversationTurn = { user: msg, assistant: null };

			// Gather subsequent assistant messages + tool-result user messages until the next real user prompt
			if (i + 1 < messages.length && messages[i + 1].role === 'assistant') {
				turn.assistant = messages[i + 1];
			}

			turns.push(turn);
		}

		i++;
	}

	return turns;
}

function sumTokens(messages: ConversationMessage[]): SessionTokens {
	const tokens: SessionTokens = {
		totalInput: 0,
		totalOutput: 0,
		totalCacheCreation: 0,
		totalCacheRead: 0
	};

	for (const msg of messages) {
		if (msg.usage) {
			tokens.totalInput += msg.usage.input_tokens ?? 0;
			tokens.totalOutput += msg.usage.output_tokens ?? 0;
			tokens.totalCacheCreation += msg.usage.cache_creation_input_tokens ?? 0;
			tokens.totalCacheRead += msg.usage.cache_read_input_tokens ?? 0;
		}
	}

	return tokens;
}

function extractMetadata(
	events: (UserEvent | AssistantEvent)[],
	messages: ConversationMessage[]
): SessionMetadata {
	let firstPrompt = '';
	let model = '';
	let gitBranch = '';
	let cwd = '';
	let version = '';

	for (const ev of events) {
		if (ev.type === 'user' && !isToolResultEvent(ev)) {
			if (!firstPrompt) {
				const content = ev.message.content;
				firstPrompt =
					typeof content === 'string'
						? content.slice(0, 500)
						: content
								.filter((b): b is { type: 'text'; text: string } => b.type === 'text')
								.map((b) => b.text)
								.join(' ')
								.slice(0, 500);
			}
			if (!gitBranch && ev.gitBranch) gitBranch = ev.gitBranch;
			if (!cwd && ev.cwd) cwd = ev.cwd;
			if (!version && ev.version) version = ev.version;
		}
		if (ev.type === 'assistant' && !model && ev.message.model) {
			model = ev.message.model;
		}
	}

	return {
		firstPrompt,
		model,
		gitBranch,
		cwd,
		version,
		messageCount: messages.length,
		startTime: null,
		endTime: null
	};
}

/**
 * Parse an array of ConversationEvents into a structured ConversationSession.
 * Filters to user/assistant events, orders by parentUuid chain, builds turns.
 */
export function parseSession(events: ConversationEvent[]): ConversationSession {
	// Filter to message events only
	const messageEvents = events.filter(
		(ev): ev is UserEvent | AssistantEvent => ev.type === 'user' || ev.type === 'assistant'
	);

	if (messageEvents.length === 0) {
		return {
			sessionId: '',
			messages: [],
			turns: [],
			metadata: {
				firstPrompt: '',
				model: '',
				gitBranch: '',
				cwd: '',
				version: '',
				messageCount: 0,
				startTime: null,
				endTime: null
			},
			tokens: { totalInput: 0, totalOutput: 0, totalCacheCreation: 0, totalCacheRead: 0 }
		};
	}

	const sessionId = messageEvents[0].sessionId;
	const ordered = orderEvents(messageEvents);
	const messages = ordered.map(eventToMessage);
	const turns = buildTurns(messages);
	const metadata = extractMetadata(ordered, messages);
	const tokens = sumTokens(messages);

	return { sessionId, messages, turns, metadata, tokens };
}
