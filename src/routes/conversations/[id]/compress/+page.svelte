<script lang="ts">
	import type { ConversationMessage, ContentBlock } from '$lib/types/index.js';
	import { getProjectShortName } from '$lib/utils/path.js';
	import { estimateTokens } from '$lib/utils/tokens.js';
	import { goto } from '$app/navigation';

	let { data } = $props();

	// Message state: track enabled, edited text, and inserted summaries
	let enabled = $state<Set<string>>(new Set(data.messages.map((m: ConversationMessage) => m.uuid)));
	let editedTexts = $state<Map<string, string>>(new Map());
	let editingUuid = $state<string | null>(null);
	let editBuffer = $state('');
	let isSaving = $state(false);
	let saveSuccess = $state(false);

	function getMessageText(msg: ConversationMessage): string {
		if (typeof msg.content === 'string') return msg.content;
		return msg.content
			.filter((b): b is { type: 'text'; text: string } => b.type === 'text')
			.map(b => b.text)
			.join('\n');
	}

	function hasToolBlocks(msg: ConversationMessage): boolean {
		if (typeof msg.content === 'string') return false;
		return msg.content.some(b => b.type === 'tool_use' || b.type === 'tool_result');
	}

	function getDisplayText(msg: ConversationMessage): string {
		if (editedTexts.has(msg.uuid)) return editedTexts.get(msg.uuid)!;
		return getMessageText(msg);
	}

	let enabledMessages = $derived(
		data.messages.filter((m: ConversationMessage) => enabled.has(m.uuid))
	);

	let originalTokens = $derived(() => {
		let text = '';
		for (const msg of data.messages) {
			text += getMessageText(msg) + '\n';
		}
		return estimateTokens(text);
	});

	let compressedTokens = $derived(() => {
		let text = '';
		for (const msg of enabledMessages) {
			text += getDisplayText(msg) + '\n';
		}
		return estimateTokens(text);
	});

	let compressionRatio = $derived(() => {
		const orig = originalTokens();
		if (orig === 0) return 0;
		return Math.round((1 - compressedTokens() / orig) * 100);
	});

	function toggleMessage(uuid: string) {
		const next = new Set(enabled);
		if (next.has(uuid)) next.delete(uuid);
		else next.add(uuid);
		enabled = next;
	}

	function toggleAll(on: boolean) {
		if (on) {
			enabled = new Set(data.messages.map((m: ConversationMessage) => m.uuid));
		} else {
			enabled = new Set();
		}
	}

	function startEdit(msg: ConversationMessage) {
		editingUuid = msg.uuid;
		editBuffer = getDisplayText(msg);
	}

	function saveEdit() {
		if (editingUuid) {
			const next = new Map(editedTexts);
			next.set(editingUuid, editBuffer);
			editedTexts = next;
		}
		editingUuid = null;
		editBuffer = '';
	}

	function cancelEdit() {
		editingUuid = null;
		editBuffer = '';
	}

	function stripToolOutput() {
		// Disable all tool result messages and strip tool blocks from assistant messages
		const next = new Set(enabled);
		for (const msg of data.messages) {
			if (msg.isToolResult) {
				next.delete(msg.uuid);
			}
			if (msg.role === 'assistant' && hasToolBlocks(msg)) {
				// Set edited text to just the text blocks
				const textOnly = getMessageText(msg);
				if (textOnly.trim()) {
					const edits = new Map(editedTexts);
					edits.set(msg.uuid, textOnly);
					editedTexts = edits;
				} else {
					next.delete(msg.uuid);
				}
			}
		}
		enabled = next;
	}

	function collapseRange(startIdx: number, endIdx: number) {
		// Disable messages in range and set a summary on the first
		const msgs = data.messages.slice(startIdx, endIdx + 1);
		const next = new Set(enabled);
		const edits = new Map(editedTexts);

		let summaryParts: string[] = [];
		for (const msg of msgs) {
			const text = getMessageText(msg).trim();
			if (text) summaryParts.push(`[${msg.role}] ${text.slice(0, 100)}`);
			if (msg !== msgs[0]) next.delete(msg.uuid);
		}

		edits.set(msgs[0].uuid, `[Summary of ${msgs.length} messages]\n${summaryParts.join('\n')}`);
		enabled = next;
		editedTexts = edits;
	}

	// Range collapse state
	let rangeStart = $state<number | null>(null);
	let rangeEnd = $state<number | null>(null);

	function toggleRangePoint(idx: number) {
		if (rangeStart === null) {
			rangeStart = idx;
		} else if (rangeEnd === null) {
			if (idx > rangeStart) {
				rangeEnd = idx;
			} else {
				rangeEnd = rangeStart;
				rangeStart = idx;
			}
		} else {
			rangeStart = idx;
			rangeEnd = null;
		}
	}

	function executeCollapse() {
		if (rangeStart !== null && rangeEnd !== null) {
			collapseRange(rangeStart, rangeEnd);
			rangeStart = null;
			rangeEnd = null;
		}
	}

	async function saveCompression() {
		isSaving = true;
		try {
			const compressedMessages = enabledMessages.map((msg: ConversationMessage) => ({
				role: msg.role,
				content: editedTexts.has(msg.uuid) ? editedTexts.get(msg.uuid) : msg.content,
				uuid: msg.uuid,
				sessionId: msg.sessionId
			}));

			const res = await fetch(`/api/conversations/${data.session.id}/compress`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					messages: compressedMessages,
					compressionType: 'manual',
					notes: `${enabledMessages.length}/${data.messages.length} messages, ${editedTexts.size} edited`
				})
			});

			if (res.ok) {
				saveSuccess = true;
				setTimeout(() => { saveSuccess = false; }, 3000);
			}
		} catch (err) {
			console.error('Failed to save compression:', err);
		} finally {
			isSaving = false;
		}
	}

	function formatTokens(n: number): string {
		if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
		if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
		return String(n);
	}
</script>

<svelte:head>
	<title>Compress - {data.session.summary ?? 'Conversation'} - CCM</title>
</svelte:head>

<div class="max-w-4xl mx-auto px-6 py-6">
	<!-- Back link -->
	<a
		href="/conversations/{data.session.id}"
		class="inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-300 transition-colors mb-4 no-underline"
	>
		<svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
			<path d="M15 19l-7-7 7-7" />
		</svg>
		Back to conversation
	</a>

	<!-- Header -->
	<div class="flex items-start justify-between gap-4 mb-6">
		<div>
			<h1 class="text-lg font-bold text-zinc-100">Compress Conversation</h1>
			<p class="text-sm text-zinc-500 mt-0.5">
				{data.session.summary ?? data.session.first_prompt ?? 'Untitled'}
			</p>
		</div>
	</div>

	<!-- Token Stats Bar -->
	<div class="bg-zinc-900 rounded-lg border border-zinc-800 p-4 mb-6">
		<div class="grid grid-cols-3 gap-4 text-center">
			<div>
				<div class="text-xs text-zinc-500 mb-1">Original</div>
				<div class="text-lg font-semibold text-zinc-300">{formatTokens(originalTokens())}</div>
				<div class="text-xs text-zinc-600">{data.messages.length} messages</div>
			</div>
			<div>
				<div class="text-xs text-zinc-500 mb-1">Compressed</div>
				<div class="text-lg font-semibold text-indigo-400">{formatTokens(compressedTokens())}</div>
				<div class="text-xs text-zinc-600">{enabledMessages.length} messages</div>
			</div>
			<div>
				<div class="text-xs text-zinc-500 mb-1">Reduction</div>
				<div class="text-lg font-semibold {compressionRatio() > 0 ? 'text-emerald-400' : 'text-zinc-400'}">
					{compressionRatio()}%
				</div>
				<div class="text-xs text-zinc-600">{editedTexts.size} edited</div>
			</div>
		</div>
	</div>

	<!-- Action buttons -->
	<div class="flex flex-wrap gap-2 mb-4">
		<button
			onclick={stripToolOutput}
			class="px-3 py-1.5 text-xs font-medium rounded-lg border border-zinc-700 text-zinc-300 hover:bg-zinc-800 transition-colors"
		>
			Strip Tool Output
		</button>
		<button
			onclick={() => toggleAll(true)}
			class="px-3 py-1.5 text-xs font-medium rounded-lg border border-zinc-700 text-zinc-300 hover:bg-zinc-800 transition-colors"
		>
			Enable All
		</button>
		<button
			onclick={() => toggleAll(false)}
			class="px-3 py-1.5 text-xs font-medium rounded-lg border border-zinc-700 text-zinc-300 hover:bg-zinc-800 transition-colors"
		>
			Disable All
		</button>
		{#if rangeStart !== null}
			<span class="px-3 py-1.5 text-xs font-medium rounded-lg border border-amber-700/50 text-amber-400 bg-amber-500/5">
				{rangeEnd !== null
					? `Range: ${rangeStart + 1} - ${rangeEnd + 1}`
					: `Start: ${rangeStart + 1} (click another to set end)`}
			</span>
			{#if rangeEnd !== null}
				<button
					onclick={executeCollapse}
					class="px-3 py-1.5 text-xs font-medium rounded-lg bg-amber-600 text-white hover:bg-amber-500 transition-colors"
				>
					Collapse Range
				</button>
			{/if}
			<button
				onclick={() => { rangeStart = null; rangeEnd = null; }}
				class="px-3 py-1.5 text-xs font-medium rounded-lg border border-zinc-700 text-zinc-400 hover:bg-zinc-800 transition-colors"
			>
				Cancel Range
			</button>
		{:else}
			<button
				onclick={() => { rangeStart = null; rangeEnd = null; }}
				class="px-3 py-1.5 text-xs font-medium rounded-lg border border-zinc-700 text-zinc-300 hover:bg-zinc-800 transition-colors"
				title="Click to start selecting a range of messages to collapse"
			>
				Select Range to Collapse
			</button>
		{/if}
	</div>

	<!-- Messages -->
	<div class="space-y-1 max-h-[55vh] overflow-y-auto mb-6">
		{#each data.messages as msg, i (msg.uuid)}
			{@const isEnabled = enabled.has(msg.uuid)}
			{@const isEditing = editingUuid === msg.uuid}
			{@const isRangeSelected = rangeStart !== null && rangeEnd !== null && i >= rangeStart && i <= rangeEnd}
			<div
				class="flex items-start gap-2 px-3 py-2 rounded-lg border transition-all
					{isRangeSelected ? 'border-amber-500/50 bg-amber-500/5' : ''}
					{isEnabled && !isRangeSelected ? 'border-zinc-800 bg-zinc-900/50' : ''}
					{!isEnabled ? 'border-zinc-800/30 opacity-35' : ''}"
			>
				<div class="flex flex-col items-center gap-1 shrink-0 mt-1">
					<input
						type="checkbox"
						checked={isEnabled}
						onchange={() => toggleMessage(msg.uuid)}
						class="accent-indigo-500"
					/>
					<span class="text-[10px] text-zinc-600">{i + 1}</span>
				</div>

				<div class="flex-1 min-w-0">
					<div class="flex items-center gap-2 mb-0.5">
						<span class="text-xs font-medium {msg.role === 'user' ? 'text-blue-400' : 'text-zinc-400'}">
							{msg.role === 'user' ? 'User' : 'Assistant'}
						</span>
						{#if msg.isToolResult}
							<span class="text-[10px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-500">tool result</span>
						{/if}
						{#if hasToolBlocks(msg)}
							<span class="text-[10px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-500">has tools</span>
						{/if}
						{#if editedTexts.has(msg.uuid)}
							<span class="text-[10px] px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-400">edited</span>
						{/if}
					</div>

					{#if isEditing}
						<textarea
							bind:value={editBuffer}
							rows="6"
							class="w-full px-3 py-2 text-xs bg-zinc-950 border border-indigo-500 rounded text-zinc-300 font-mono focus:outline-none resize-y"
						></textarea>
						<div class="flex gap-2 mt-1">
							<button
								onclick={saveEdit}
								class="px-2 py-1 text-xs font-medium rounded bg-indigo-600 text-white hover:bg-indigo-500 transition-colors"
							>
								Save
							</button>
							<button
								onclick={cancelEdit}
								class="px-2 py-1 text-xs text-zinc-400 hover:text-zinc-200 transition-colors"
							>
								Cancel
							</button>
						</div>
					{:else}
						<div class="text-xs text-zinc-400 line-clamp-3 whitespace-pre-wrap">{getDisplayText(msg).slice(0, 300)}</div>
						{#if isEnabled}
							<div class="flex gap-2 mt-1">
								<button
									onclick={() => startEdit(msg)}
									class="text-[10px] text-zinc-600 hover:text-indigo-400 transition-colors"
								>
									Edit
								</button>
								{#if rangeStart === null}
									<button
										onclick={() => toggleRangePoint(i)}
										class="text-[10px] text-zinc-600 hover:text-amber-400 transition-colors"
									>
										Range start
									</button>
								{:else if rangeEnd === null}
									<button
										onclick={() => toggleRangePoint(i)}
										class="text-[10px] text-zinc-600 hover:text-amber-400 transition-colors"
									>
										Range end
									</button>
								{/if}
							</div>
						{/if}
					{/if}
				</div>
			</div>
		{/each}
	</div>

	<!-- Previous compressions -->
	{#if data.compressions.length > 0}
		<div class="mb-6">
			<h2 class="text-sm font-semibold text-zinc-400 mb-2">Previous Compressions</h2>
			<div class="space-y-1">
				{#each data.compressions as comp}
					<div class="flex items-center justify-between px-3 py-2 bg-zinc-900 rounded-lg border border-zinc-800 text-xs">
						<span class="text-zinc-400">{comp.compression_type}</span>
						<span class="text-zinc-500">
							{formatTokens(comp.original_tokens)} &rarr; {formatTokens(comp.compressed_tokens)}
							({Math.round(comp.compression_ratio * 100)}%)
						</span>
						<span class="text-zinc-600">{comp.created_at}</span>
					</div>
				{/each}
			</div>
		</div>
	{/if}

	<!-- Save -->
	<div class="flex items-center justify-between pt-4 border-t border-zinc-800">
		<a
			href="/conversations/{data.session.id}"
			class="px-4 py-2 text-sm text-zinc-400 hover:text-zinc-200 transition-colors no-underline"
		>
			Cancel
		</a>
		<div class="flex items-center gap-3">
			{#if saveSuccess}
				<span class="text-sm text-emerald-400">Saved successfully!</span>
			{/if}
			<button
				onclick={saveCompression}
				disabled={isSaving || enabledMessages.length === 0}
				class="px-5 py-2 text-sm font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
			>
				{isSaving ? 'Saving...' : 'Save Compression'}
			</button>
		</div>
	</div>
</div>
