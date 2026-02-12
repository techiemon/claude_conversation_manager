import type { ContentBlock } from '$lib/types/index.js';

/**
 * Narrow content to ContentBlock array, wrapping strings.
 * Client-safe version of normalizeContent.
 */
export function normalizeContent(content: string | ContentBlock[]): ContentBlock[] {
	if (typeof content === 'string') {
		return [{ type: 'text', text: content }];
	}
	return content;
}
