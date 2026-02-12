// ─── Content Blocks ──────────────────────────────────────────────────────────

export interface TextBlock {
	type: 'text';
	text: string;
}

export interface ThinkingBlock {
	type: 'thinking';
	thinking: string;
}

export interface ToolUseBlock {
	type: 'tool_use';
	id: string;
	name: string;
	input: Record<string, unknown>;
}

export interface ToolResultBlock {
	type: 'tool_result';
	tool_use_id: string;
	content: string | unknown[];
	is_error?: boolean;
}

export type ContentBlock = TextBlock | ThinkingBlock | ToolUseBlock | ToolResultBlock;

// ─── Token Usage ─────────────────────────────────────────────────────────────

export interface TokenUsage {
	input_tokens: number;
	cache_creation_input_tokens: number;
	cache_read_input_tokens: number;
	output_tokens: number;
}

export interface SessionTokens {
	totalInput: number;
	totalOutput: number;
	totalCacheCreation: number;
	totalCacheRead: number;
}

// ─── Messages ────────────────────────────────────────────────────────────────

export interface ConversationMessage {
	role: 'user' | 'assistant';
	content: string | ContentBlock[];
	uuid: string;
	parentUuid: string | null;
	sessionId: string;
	model?: string;
	usage?: TokenUsage;
	isToolResult?: boolean;
	isCompactSummary?: boolean;
	isMeta?: boolean;
	timestamp?: string;
}

// ─── Raw JSONL Events (discriminated union on `type`) ────────────────────────

export interface UserMessage {
	role: 'user';
	content: string | ContentBlock[];
}

export interface AssistantMessage {
	model?: string;
	id?: string;
	type: 'message';
	role: 'assistant';
	content: ContentBlock[];
	stop_reason?: string;
	usage?: TokenUsage;
}

interface BaseEvent {
	uuid: string;
	parentUuid: string | null;
	sessionId: string;
	isSidechain?: boolean;
	version?: string;
}

export interface UserEvent extends BaseEvent {
	type: 'user';
	userType?: string;
	cwd?: string;
	gitBranch?: string;
	message: UserMessage;
	isCompactSummary?: boolean;
	isMeta?: boolean;
}

export interface AssistantEvent extends BaseEvent {
	type: 'assistant';
	slug?: string;
	message: AssistantMessage;
	isCompactSummary?: boolean;
	isMeta?: boolean;
}

export interface FileHistoryEvent {
	type: 'file-history-snapshot';
	messageId: string;
	snapshot: {
		messageId: string;
		trackedFileBackups: Record<string, unknown>;
		timestamp: string;
	};
	isSnapshotUpdate: boolean;
	uuid?: string;
	parentUuid?: string | null;
	sessionId?: string;
}

export interface SummaryEvent extends BaseEvent {
	type: 'summary';
	summary: string;
}

export interface UnknownEvent {
	type: string;
	[key: string]: unknown;
}

export type ConversationEvent =
	| UserEvent
	| AssistantEvent
	| FileHistoryEvent
	| SummaryEvent
	| UnknownEvent;

// ─── Session Index (sessions-index.json) ─────────────────────────────────────

export interface SessionIndexEntry {
	sessionId: string;
	fullPath: string;
	fileMtime: number;
	firstPrompt: string;
	summary: string;
	messageCount: number;
	created: string;
	modified: string;
	gitBranch: string;
	projectPath: string;
	isSidechain: boolean;
}

export interface SessionsIndex {
	version: number;
	entries: SessionIndexEntry[];
}

// ─── Conversation Turn & Session ─────────────────────────────────────────────

export interface ConversationTurn {
	user: ConversationMessage;
	assistant: ConversationMessage | null;
}

export interface ConversationSession {
	sessionId: string;
	messages: ConversationMessage[];
	turns: ConversationTurn[];
	metadata: SessionMetadata;
	tokens: SessionTokens;
}

export interface SessionMetadata {
	firstPrompt: string;
	model: string;
	gitBranch: string;
	cwd: string;
	version: string;
	messageCount: number;
	startTime: string | null;
	endTime: string | null;
}

// ─── DB Models ───────────────────────────────────────────────────────────────

export interface Session {
	id: string;
	project_path: string;
	project_dir: string;
	file_path: string;
	file_mtime: number | null;
	summary: string | null;
	first_prompt: string | null;
	message_count: number;
	total_tokens: number;
	input_tokens: number;
	output_tokens: number;
	model: string | null;
	git_branch: string | null;
	created_at: string;
	modified_at: string;
	duration_seconds: number;
	is_sidechain: number;
	is_deleted: number;
	is_starred: number;
	label: string | null;
	notes: string | null;
	indexed_at: string | null;
}

export interface Tag {
	id: number;
	name: string;
	color: string;
	created_at: string;
}

export interface SessionTag {
	session_id: string;
	tag_id: number;
}

// ─── Search ──────────────────────────────────────────────────────────────────

export interface SearchQuery {
	text: string;
	projectPath?: string;
	gitBranch?: string;
	model?: string;
	tags?: string[];
	dateFrom?: string;
	dateTo?: string;
	limit?: number;
	offset?: number;
}

export interface SearchResult extends Session {
	snippet: string;
	rank: number;
}

// ─── Compression & Combination ───────────────────────────────────────────────

export interface Compression {
	id: string;
	session_id: string;
	compression_type: string;
	original_tokens: number;
	compressed_tokens: number;
	compression_ratio: number;
	output_path: string;
	created_at: string;
}

export interface Combination {
	id: string;
	name: string;
	description: string | null;
	source_session_ids: string;
	output_path: string;
	created_at: string;
	total_tokens: number;
}

// ─── Export ──────────────────────────────────────────────────────────────────

export type ExportFormat = 'compact_summary' | 'condensed_jsonl' | 'memory_file' | 'clipboard';

// ─── Backup & Revision ──────────────────────────────────────────────────────

export interface Backup {
	id: string;
	name: string;
	session_count: number;
	total_size: number;
	backup_path: string;
	manifest: string | null;
	created_at: string;
}

export interface Revision {
	id: number;
	session_id: string;
	operation: string;
	before_snapshot: string | null;
	after_snapshot: string | null;
	created_at: string;
}

// ─── App Settings ────────────────────────────────────────────────────────────

export interface AppSettings {
	source_dirs: string[];
	dark_mode: boolean;
	auto_index_interval: number;
	anthropic_api_key: string;
}

// ─── Pagination ──────────────────────────────────────────────────────────────

export interface PaginatedResult<T> {
	data: T[];
	total: number;
	page: number;
	limit: number;
}
