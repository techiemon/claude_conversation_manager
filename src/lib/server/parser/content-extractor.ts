import type { ConversationMessage, ConversationSession, ContentBlock } from '$lib/types/index.js';
import { normalizeContent } from './event-parser.js';

function summarizeToolInput(input: Record<string, unknown>): string {
	// For common tools, produce a short summary
	if (typeof input.command === 'string') {
		return input.command.slice(0, 120);
	}
	if (typeof input.file_path === 'string') {
		return input.file_path;
	}
	if (typeof input.pattern === 'string') {
		return input.pattern;
	}
	if (typeof input.query === 'string') {
		return input.query.slice(0, 120);
	}
	const keys = Object.keys(input);
	if (keys.length === 0) return '{}';
	return keys.join(', ');
}

function extractBlockText(block: ContentBlock): string {
	switch (block.type) {
		case 'text':
			return block.text;
		case 'thinking':
			return block.thinking;
		case 'tool_use':
			return `[Tool: ${block.name}] ${summarizeToolInput(block.input)}`;
		case 'tool_result': {
			const content = block.content;
			if (typeof content === 'string') return `[Result] ${content.slice(0, 200)}`;
			if (Array.isArray(content)) {
				return content
					.map((item) => {
						if (typeof item === 'string') return item;
						if (typeof item === 'object' && item !== null && 'text' in item) {
							return (item as { text: string }).text;
						}
						return '';
					})
					.join(' ')
					.slice(0, 200);
			}
			return '[Result]';
		}
		default:
			return '';
	}
}

/**
 * Extract displayable text from a single ConversationMessage.
 */
export function extractText(message: ConversationMessage): string {
	const blocks = normalizeContent(message.content);
	return blocks.map(extractBlockText).filter(Boolean).join('\n');
}

/**
 * Extract all text from a session for full-text search indexing.
 * Concatenates user prompts and assistant text responses.
 */
export function extractSessionText(session: ConversationSession): string {
	const parts: string[] = [];

	for (const msg of session.messages) {
		if (msg.isToolResult) continue; // skip tool results for FTS

		const blocks = normalizeContent(msg.content);
		for (const block of blocks) {
			if (block.type === 'text') {
				parts.push(block.text);
			} else if (block.type === 'thinking') {
				parts.push(block.thinking);
			}
		}
	}

	return parts.join('\n');
}
