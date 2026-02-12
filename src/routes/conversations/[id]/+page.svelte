<script lang="ts">
	import type { ConversationMessage } from '$lib/types/index.js';
	import { getProjectShortName } from '$lib/utils/path.js';
	import { formatDate, formatDuration } from '$lib/utils/time.js';
	import MessageBubble from '$lib/components/conversations/MessageBubble.svelte';
	import ExportDialog from '$lib/components/export/ExportDialog.svelte';

	let { data } = $props();

	let messages = $state<ConversationMessage[]>(data.messages);
	let hasMore = $state(data.hasMore);
	let isLoadingMore = $state(false);
	let showExport = $state(false);

	// Reset state when navigating to a different conversation
	$effect(() => {
		messages = data.messages;
		hasMore = data.hasMore;
	});

	async function loadMore() {
		if (isLoadingMore || !hasMore) return;
		isLoadingMore = true;
		try {
			const res = await fetch(
				`/api/conversations/${data.session.id}/messages?offset=${messages.length}&limit=50`
			);
			if (res.ok) {
				const result = await res.json();
				messages = [...messages, ...result.messages];
				hasMore = result.hasMore;
			}
		} catch (err) {
			console.error('Failed to load more messages:', err);
		} finally {
			isLoadingMore = false;
		}
	}

	function formatTokens(n: number): string {
		if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
		if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
		return String(n);
	}
</script>

<svelte:head>
	<title>{data.session.summary ?? 'Conversation'} - CCM</title>
</svelte:head>

<div class="max-w-4xl mx-auto px-6 py-6">
	<!-- Back link -->
	<a href="/" class="inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-300 transition-colors mb-4 no-underline">
		<svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
			<path d="M15 19l-7-7 7-7" />
		</svg>
		Back to conversations
	</a>

	<!-- Session Header -->
	<div class="bg-zinc-900 rounded-lg border border-zinc-800 p-5 mb-6">
		<div class="flex items-start justify-between gap-4 mb-3">
			<div>
				<h1 class="text-lg font-semibold text-zinc-100 mb-1">
					{data.session.summary ?? data.session.first_prompt ?? 'Untitled Conversation'}
				</h1>
				<div class="flex items-center gap-2 flex-wrap">
					<span class="text-indigo-400 text-sm font-medium">
						{getProjectShortName(data.session.project_path)}
					</span>
					{#if data.session.git_branch}
						<span class="inline-flex items-center px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 font-mono text-xs">
							{data.session.git_branch}
						</span>
					{/if}
					{#each data.tags as tag}
						<span
							class="inline-flex items-center px-1.5 py-0.5 rounded-full text-xs font-medium"
							style="background-color: {tag.color}20; color: {tag.color};"
						>
							{tag.name}
						</span>
					{/each}
				</div>
			</div>
			<div class="flex items-center gap-2 shrink-0">
				{#if data.session.is_starred}
					<span class="text-yellow-500 text-lg">&#9733;</span>
				{/if}
				<a
					href="/conversations/{data.session.id}/compress"
					class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-zinc-700 text-zinc-300 hover:bg-zinc-800 transition-colors no-underline"
				>
					<svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
						<path d="M19 14l-7 7m0 0l-7-7m7 7V3" />
					</svg>
					Compress
				</a>
				<button
					onclick={() => { showExport = true; }}
					class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-500 transition-colors"
				>
					<svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
						<path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
					</svg>
					Export
				</button>
			</div>
		</div>

		<div class="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
			<div>
				<div class="text-zinc-500 text-xs mb-0.5">Model</div>
				<div class="text-zinc-300">{data.session.model ?? 'Unknown'}</div>
			</div>
			<div>
				<div class="text-zinc-500 text-xs mb-0.5">Date</div>
				<div class="text-zinc-300">{formatDate(data.session.created_at)}</div>
			</div>
			<div>
				<div class="text-zinc-500 text-xs mb-0.5">Duration</div>
				<div class="text-zinc-300">{formatDuration(data.session.duration_seconds * 1000)}</div>
			</div>
			<div>
				<div class="text-zinc-500 text-xs mb-0.5">Messages</div>
				<div class="text-zinc-300">{data.totalMessages}</div>
			</div>
			<div>
				<div class="text-zinc-500 text-xs mb-0.5">Total Tokens</div>
				<div class="text-zinc-300">{formatTokens(data.session.total_tokens)}</div>
			</div>
			<div>
				<div class="text-zinc-500 text-xs mb-0.5">Input Tokens</div>
				<div class="text-zinc-300">{formatTokens(data.session.input_tokens)}</div>
			</div>
			<div>
				<div class="text-zinc-500 text-xs mb-0.5">Output Tokens</div>
				<div class="text-zinc-300">{formatTokens(data.session.output_tokens)}</div>
			</div>
			<div>
				<div class="text-zinc-500 text-xs mb-0.5">Path</div>
				<div class="text-zinc-300 truncate" title={data.session.project_path}>{data.session.project_path}</div>
			</div>
		</div>
	</div>

	<!-- Messages -->
	<div class="space-y-4">
		{#each messages as message (message.uuid)}
			<MessageBubble {message} />
		{/each}
	</div>

	<!-- Load More -->
	{#if hasMore}
		<div class="flex justify-center py-6">
			<button
				onclick={loadMore}
				disabled={isLoadingMore}
				class="px-6 py-2 text-sm font-medium text-zinc-300 bg-zinc-800 rounded-lg hover:bg-zinc-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
			>
				{isLoadingMore ? 'Loading...' : `Load more messages (${data.totalMessages - messages.length} remaining)`}
			</button>
		</div>
	{/if}

	{#if messages.length === 0}
		<div class="text-center py-12 text-zinc-500">
			<p>No messages found in this conversation.</p>
			<p class="text-sm mt-1">The JSONL file may be empty or unreadable.</p>
		</div>
	{/if}
</div>

<ExportDialog
	open={showExport}
	sessionId={data.session.id}
	sessionSummary={data.session.summary ?? data.session.first_prompt ?? 'Untitled'}
	onclose={() => { showExport = false; }}
/>
