import type { Session, ConversationSession, ConversationMessage, ExportFormat, ContentBlock } from '$lib/types/index.js';
import { normalizeContent } from '$lib/server/parser/event-parser.js';
import { getProjectShortName } from '$lib/utils/path.js';
import { formatDate } from '$lib/utils/time.js';

function getTextBlocks(message: ConversationMessage): string[] {
	const blocks = normalizeContent(message.content);
	const texts: string[] = [];
	for (const block of blocks) {
		if (block.type === 'text') texts.push(block.text);
	}
	return texts;
}

function getTextOnly(message: ConversationMessage): string {
	return getTextBlocks(message).join('\n');
}

function extractToolNames(blocks: ContentBlock[]): string[] {
	const names: string[] = [];
	for (const block of blocks) {
		if (block.type === 'tool_use') names.push(block.name);
	}
	return names;
}

function extractBashCommands(blocks: ContentBlock[]): string[] {
	const commands: string[] = [];
	for (const block of blocks) {
		if (block.type === 'tool_use' && block.name === 'Bash') {
			const cmd = block.input?.command;
			if (typeof cmd === 'string') commands.push(cmd.slice(0, 200));
		}
	}
	return commands;
}

function extractFilePaths(blocks: ContentBlock[]): string[] {
	const paths: string[] = [];
	for (const block of blocks) {
		if (block.type === 'tool_use') {
			const fp = block.input?.file_path ?? block.input?.path;
			if (typeof fp === 'string') paths.push(fp);
		}
	}
	return paths;
}

function formatCompactSummary(session: Session, conversation: ConversationSession): string {
	const project = getProjectShortName(session.project_path);
	const date = formatDate(session.created_at);
	const model = session.model ?? 'Unknown';
	const summary = session.summary ?? session.first_prompt ?? 'Untitled';

	const decisions: string[] = [];
	const filesModified = new Set<string>();
	const commands: string[] = [];
	const keyContext: string[] = [];

	for (const msg of conversation.messages) {
		const blocks = normalizeContent(msg.content);

		if (msg.role === 'assistant') {
			// Extract text for decisions/context
			for (const block of blocks) {
				if (block.type === 'text') {
					const lines = block.text.split('\n');
					for (const line of lines) {
						const trimmed = line.trim();
						if (trimmed.startsWith('- ') && trimmed.length > 10 && trimmed.length < 200) {
							if (decisions.length < 20) decisions.push(trimmed);
						}
					}
				}
			}
		}

		// Extract file paths and commands from all messages
		for (const fp of extractFilePaths(blocks)) {
			filesModified.add(fp);
		}
		for (const cmd of extractBashCommands(blocks)) {
			if (commands.length < 20) commands.push(cmd);
		}
	}

	// Grab first user prompt as key context
	for (const turn of conversation.turns) {
		const text = getTextOnly(turn.user);
		if (text.trim() && keyContext.length < 5) {
			keyContext.push(text.slice(0, 300));
		}
	}

	const lines: string[] = [
		`# Session Summary: ${summary}`,
		'',
		`**Project**: ${project} | **Date**: ${date} | **Model**: ${model}`,
		`**Messages**: ${conversation.messages.length} | **Tokens**: ${session.total_tokens}`,
		''
	];

	if (decisions.length > 0) {
		lines.push('## Decisions Made', '');
		for (const d of decisions.slice(0, 10)) lines.push(d);
		lines.push('');
	}

	if (filesModified.size > 0) {
		lines.push('## Code Changes', '');
		for (const f of [...filesModified].slice(0, 20)) lines.push(`- ${f}`);
		lines.push('');
	}

	if (commands.length > 0) {
		lines.push('## Commands Run', '');
		for (const c of commands.slice(0, 10)) lines.push(`- \`${c}\``);
		lines.push('');
	}

	if (keyContext.length > 0) {
		lines.push('## Key Context', '');
		for (const ctx of keyContext) {
			lines.push(`> ${ctx.replace(/\n/g, '\n> ')}`, '');
		}
	}

	return lines.join('\n');
}

function formatCondensedJsonl(conversation: ConversationSession): string {
	const lines: string[] = [];

	for (const msg of conversation.messages) {
		if (msg.isToolResult) continue;

		const blocks = normalizeContent(msg.content);
		const textBlocks = blocks.filter(b => b.type === 'text');

		if (textBlocks.length === 0) continue;

		const simplified = {
			role: msg.role,
			content: textBlocks.length === 1 && textBlocks[0].type === 'text'
				? textBlocks[0].text
				: textBlocks,
			uuid: msg.uuid
		};

		lines.push(JSON.stringify(simplified));
	}

	return lines.join('\n');
}

function formatMemoryFile(session: Session, conversation: ConversationSession): string {
	const summary = session.summary ?? session.first_prompt ?? 'Untitled';
	const date = formatDate(session.created_at);
	const project = getProjectShortName(session.project_path);

	const facts: string[] = [];
	const decisions: string[] = [];
	const patterns: string[] = [];
	const paths = new Set<string>();

	for (const msg of conversation.messages) {
		const blocks = normalizeContent(msg.content);

		for (const fp of extractFilePaths(blocks)) {
			paths.add(fp);
		}

		if (msg.role === 'assistant') {
			for (const block of blocks) {
				if (block.type === 'text') {
					const lines = block.text.split('\n');
					for (const line of lines) {
						const trimmed = line.trim();
						if (trimmed.startsWith('- ') && trimmed.length > 10 && trimmed.length < 200) {
							if (facts.length < 15) facts.push(trimmed);
						}
					}
				}
			}
		}
	}

	// Extract user decisions from prompts
	for (const turn of conversation.turns) {
		const text = getTextOnly(turn.user).trim();
		if (text && text.length > 10 && text.length < 300) {
			if (decisions.length < 10) decisions.push(`- ${text.split('\n')[0]}`);
		}
	}

	const lines: string[] = [
		`# Memory: ${summary}`,
		'',
		`Context from conversation on ${date} in project **${project}**.`,
		''
	];

	if (facts.length > 0) {
		lines.push('## Key Facts', '');
		for (const f of facts) lines.push(f);
		lines.push('');
	}

	if (decisions.length > 0) {
		lines.push('## Decisions', '');
		for (const d of decisions) lines.push(d);
		lines.push('');
	}

	if (patterns.length > 0) {
		lines.push('## Code Patterns', '');
		for (const p of patterns) lines.push(p);
		lines.push('');
	}

	if (paths.size > 0) {
		lines.push('## Important Paths', '');
		for (const p of [...paths].slice(0, 15)) lines.push(`- ${p}`);
		lines.push('');
	}

	return lines.join('\n');
}

function formatClipboard(session: Session, conversation: ConversationSession): string {
	const summary = session.summary ?? session.first_prompt ?? 'Untitled';

	const lines: string[] = [
		`Here is context from a previous conversation about "${summary}":`,
		''
	];

	for (const turn of conversation.turns) {
		const userText = getTextOnly(turn.user).trim();
		if (!userText) continue;

		lines.push(`**User**: ${userText}`, '');

		if (turn.assistant) {
			const assistantText = getTextOnly(turn.assistant).trim();
			if (assistantText) {
				lines.push(`**Assistant**: ${assistantText}`, '');
			}
		}

		lines.push('---', '');
	}

	return lines.join('\n');
}

export async function exportSession(
	session: Session,
	conversation: ConversationSession,
	format: ExportFormat
): Promise<{ content: string; filename: string; mimeType: string }> {
	const baseName = (session.summary ?? session.id).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 60);

	switch (format) {
		case 'compact_summary': {
			const content = formatCompactSummary(session, conversation);
			return { content, filename: `${baseName}_summary.md`, mimeType: 'text/markdown' };
		}
		case 'condensed_jsonl': {
			const content = formatCondensedJsonl(conversation);
			return { content, filename: `${baseName}_condensed.jsonl`, mimeType: 'application/x-ndjson' };
		}
		case 'memory_file': {
			const content = formatMemoryFile(session, conversation);
			return { content, filename: `${baseName}_memory.md`, mimeType: 'text/markdown' };
		}
		case 'clipboard': {
			const content = formatClipboard(session, conversation);
			return { content, filename: `${baseName}_clipboard.txt`, mimeType: 'text/plain' };
		}
		default:
			throw new Error(`Unknown export format: ${format}`);
	}
}
