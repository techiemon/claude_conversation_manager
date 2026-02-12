<script lang="ts">
	import type { Session, ConversationMessage } from '$lib/types/index.js';
	import { getProjectShortName } from '$lib/utils/path.js';
	import { formatDate } from '$lib/utils/time.js';
	import { estimateTokens } from '$lib/utils/tokens.js';
	import { goto } from '$app/navigation';

	let { data } = $props();

	// Wizard state
	let step = $state(1);
	let search = $state('');
	let selectedIds = $state<Set<string>>(new Set());
	let previewMessages = $state<(ConversationMessage & { sourceSessionIndex?: number })[]>([]);
	let previewSessions = $state<Session[]>([]);
	let isLoadingPreview = $state(false);
	let enabledMessages = $state<Set<string>>(new Set());
	let messageOrder = $state<string[]>([]);
	let combinationName = $state('');
	let combinationDescription = $state('');
	let isSaving = $state(false);
	let saveError = $state('');

	let filteredSessions = $derived(
		data.sessions.filter((s: Session) => {
			if (!search) return true;
			const q = search.toLowerCase();
			return (
				(s.summary ?? '').toLowerCase().includes(q) ||
				(s.first_prompt ?? '').toLowerCase().includes(q) ||
				s.project_path.toLowerCase().includes(q)
			);
		})
	);

	let selectedCount = $derived(selectedIds.size);
	let canProceed = $derived(selectedIds.size >= 2);

	// Color palette for source sessions
	const sessionColors = [
		'border-blue-500/50 bg-blue-500/5',
		'border-emerald-500/50 bg-emerald-500/5',
		'border-amber-500/50 bg-amber-500/5',
		'border-purple-500/50 bg-purple-500/5',
		'border-rose-500/50 bg-rose-500/5',
		'border-cyan-500/50 bg-cyan-500/5'
	];

	const sessionDotColors = [
		'bg-blue-500',
		'bg-emerald-500',
		'bg-amber-500',
		'bg-purple-500',
		'bg-rose-500',
		'bg-cyan-500'
	];

	function toggleSession(id: string) {
		const next = new Set(selectedIds);
		if (next.has(id)) {
			next.delete(id);
		} else {
			next.add(id);
		}
		selectedIds = next;
	}

	function toggleAll() {
		if (selectedIds.size === filteredSessions.length) {
			selectedIds = new Set();
		} else {
			selectedIds = new Set(filteredSessions.map((s: Session) => s.id));
		}
	}

	async function loadPreview() {
		isLoadingPreview = true;
		try {
			const res = await fetch('/api/combine/preview', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ sessionIds: [...selectedIds] })
			});
			if (res.ok) {
				const result = await res.json();
				previewMessages = result.messages;
				previewSessions = result.sessions;
				enabledMessages = new Set(result.messages.map((m: ConversationMessage) => m.uuid));
				messageOrder = result.messages.map((m: ConversationMessage) => m.uuid);
			}
		} catch (err) {
			console.error('Failed to load preview:', err);
		} finally {
			isLoadingPreview = false;
		}
	}

	function toggleMessage(uuid: string) {
		const next = new Set(enabledMessages);
		if (next.has(uuid)) {
			next.delete(uuid);
		} else {
			next.add(uuid);
		}
		enabledMessages = next;
	}

	function moveMessage(uuid: string, direction: -1 | 1) {
		const idx = messageOrder.indexOf(uuid);
		const target = idx + direction;
		if (target < 0 || target >= messageOrder.length) return;
		const next = [...messageOrder];
		[next[idx], next[target]] = [next[target], next[idx]];
		messageOrder = next;
	}

	function getMessageText(msg: ConversationMessage): string {
		if (typeof msg.content === 'string') return msg.content.slice(0, 200);
		const texts = msg.content
			.filter((b): b is { type: 'text'; text: string } => b.type === 'text')
			.map(b => b.text);
		return texts.join(' ').slice(0, 200);
	}

	let enabledCount = $derived(enabledMessages.size);
	let enabledTokenEstimate = $derived(() => {
		const msgs = messageOrder
			.filter(uuid => enabledMessages.has(uuid))
			.map(uuid => previewMessages.find(m => m.uuid === uuid))
			.filter(Boolean);
		let text = '';
		for (const msg of msgs) {
			if (msg) text += getMessageText(msg) + '\n';
		}
		return estimateTokens(text);
	});

	async function nextStep() {
		if (step === 1 && canProceed) {
			await loadPreview();
			step = 2;
		} else if (step === 2) {
			step = 3;
		} else if (step === 3) {
			step = 4;
		}
	}

	function prevStep() {
		if (step > 1) step--;
	}

	async function saveCombination() {
		if (!combinationName.trim()) {
			saveError = 'Please enter a name for the combination.';
			return;
		}
		isSaving = true;
		saveError = '';
		try {
			const orderedUuids = messageOrder.filter(uuid => enabledMessages.has(uuid));
			const res = await fetch('/api/combine', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					name: combinationName.trim(),
					description: combinationDescription.trim() || undefined,
					sessionIds: [...selectedIds],
					messages: orderedUuids
				})
			});
			if (res.ok) {
				goto('/');
			} else {
				const err = await res.json();
				saveError = err.message ?? 'Failed to save combination.';
			}
		} catch (err) {
			saveError = 'Failed to save combination.';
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
	<title>Combine Conversations - CCM</title>
</svelte:head>

<div class="max-w-5xl mx-auto px-6 py-6">
	<!-- Header -->
	<div class="mb-6">
		<a href="/" class="inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-300 transition-colors mb-3 no-underline">
			<svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
				<path d="M15 19l-7-7 7-7" />
			</svg>
			Back
		</a>
		<h1 class="text-xl font-bold text-zinc-100">Combine Conversations</h1>
		<p class="text-sm text-zinc-500 mt-1">Merge multiple sessions into a single conversation thread.</p>
	</div>

	<!-- Step Indicator -->
	<div class="flex items-center gap-2 mb-8">
		{#each [
			{ num: 1, label: 'Select Sessions' },
			{ num: 2, label: 'Preview Timeline' },
			{ num: 3, label: 'Edit & Reorder' },
			{ num: 4, label: 'Save' }
		] as s}
			<div class="flex items-center gap-2 {s.num < 4 ? 'flex-1' : ''}">
				<div class="flex items-center gap-2">
					<div class="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold
						{step >= s.num ? 'bg-indigo-600 text-white' : 'bg-zinc-800 text-zinc-500'}">
						{step > s.num ? '&#10003;' : s.num}
					</div>
					<span class="text-sm {step >= s.num ? 'text-zinc-200' : 'text-zinc-600'}">
						{s.label}
					</span>
				</div>
				{#if s.num < 4}
					<div class="flex-1 h-px {step > s.num ? 'bg-indigo-600' : 'bg-zinc-800'}"></div>
				{/if}
			</div>
		{/each}
	</div>

	<!-- Step 1: Select Sessions -->
	{#if step === 1}
		<div>
			<!-- Search -->
			<div class="mb-4">
				<input
					type="text"
					bind:value={search}
					placeholder="Search sessions..."
					class="w-full px-4 py-2 text-sm bg-zinc-900 border border-zinc-800 rounded-lg text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-indigo-500 transition-colors"
				/>
			</div>

			<!-- Select all -->
			<div class="flex items-center justify-between mb-3 px-1">
				<label class="flex items-center gap-2 text-sm text-zinc-400 cursor-pointer">
					<input
						type="checkbox"
						checked={selectedIds.size === filteredSessions.length && filteredSessions.length > 0}
						onchange={toggleAll}
						class="accent-indigo-500"
					/>
					Select all ({filteredSessions.length})
				</label>
				<span class="text-sm text-zinc-500">{selectedCount} selected</span>
			</div>

			<!-- Session list -->
			<div class="space-y-1 max-h-[50vh] overflow-y-auto">
				{#each filteredSessions as session (session.id)}
					<button
						onclick={() => toggleSession(session.id)}
						class="w-full flex items-center gap-3 px-4 py-3 rounded-lg border transition-all text-left
							{selectedIds.has(session.id)
								? 'border-indigo-500/50 bg-indigo-500/5'
								: 'border-zinc-800 hover:border-zinc-700 hover:bg-zinc-800/30'}"
					>
						<input
							type="checkbox"
							checked={selectedIds.has(session.id)}
							onclick={(e: MouseEvent) => e.stopPropagation()}
							onchange={() => toggleSession(session.id)}
							class="accent-indigo-500 shrink-0"
						/>
						<div class="flex-1 min-w-0">
							<div class="text-sm font-medium text-zinc-200 truncate">
								{session.summary ?? session.first_prompt ?? 'Untitled'}
							</div>
							<div class="flex items-center gap-2 mt-0.5">
								<span class="text-xs text-indigo-400">{getProjectShortName(session.project_path)}</span>
								<span class="text-xs text-zinc-600">{formatDate(session.created_at)}</span>
								<span class="text-xs text-zinc-600">{session.message_count} msgs</span>
								<span class="text-xs text-zinc-600">{formatTokens(session.total_tokens)} tokens</span>
							</div>
						</div>
					</button>
				{/each}
			</div>

			{#if filteredSessions.length === 0}
				<div class="text-center py-12 text-zinc-500 text-sm">
					{search ? 'No sessions match your search.' : 'No sessions available. Index your conversations first.'}
				</div>
			{/if}
		</div>

	<!-- Step 2: Preview Timeline -->
	{:else if step === 2}
		<div>
			{#if isLoadingPreview}
				<div class="flex items-center justify-center py-20 text-zinc-500">
					<svg class="animate-spin w-5 h-5 mr-3" fill="none" viewBox="0 0 24 24">
						<circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
						<path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
					</svg>
					Loading preview...
				</div>
			{:else}
				<!-- Session legend -->
				<div class="flex flex-wrap gap-3 mb-4 p-3 bg-zinc-900 rounded-lg border border-zinc-800">
					{#each previewSessions as session, i}
						<div class="flex items-center gap-2">
							<div class="w-3 h-3 rounded-full {sessionDotColors[i % sessionDotColors.length]}"></div>
							<span class="text-xs text-zinc-400 truncate max-w-48">
								{session.summary ?? session.first_prompt ?? 'Session ' + (i + 1)}
							</span>
						</div>
					{/each}
				</div>

				<div class="text-xs text-zinc-500 mb-3">{previewMessages.length} messages total, sorted by timestamp</div>

				<!-- Timeline -->
				<div class="space-y-2 max-h-[55vh] overflow-y-auto">
					{#each previewMessages as msg, i (msg.uuid)}
						{@const srcIdx = msg.sourceSessionIndex ?? 0}
						<div class="flex gap-3 items-start px-3 py-2 rounded-lg border-l-2 {sessionColors[srcIdx % sessionColors.length]}">
							<div class="w-3 h-3 rounded-full shrink-0 mt-1 {sessionDotColors[srcIdx % sessionDotColors.length]}"></div>
							<div class="flex-1 min-w-0">
								<div class="flex items-center gap-2 mb-0.5">
									<span class="text-xs font-medium {msg.role === 'user' ? 'text-blue-400' : 'text-zinc-400'}">
										{msg.role === 'user' ? 'User' : 'Assistant'}
									</span>
									{#if msg.timestamp}
										<span class="text-xs text-zinc-600">{msg.timestamp}</span>
									{/if}
								</div>
								<div class="text-xs text-zinc-400 truncate">{getMessageText(msg)}</div>
							</div>
						</div>
					{/each}
				</div>
			{/if}
		</div>

	<!-- Step 3: Edit & Reorder -->
	{:else if step === 3}
		<div>
			<div class="flex items-center justify-between mb-4">
				<div class="text-sm text-zinc-400">
					{enabledCount} of {messageOrder.length} messages enabled
					<span class="text-zinc-600 ml-2">~{formatTokens(enabledTokenEstimate())} tokens</span>
				</div>
			</div>

			<div class="space-y-1 max-h-[55vh] overflow-y-auto">
				{#each messageOrder as uuid, i (uuid)}
					{@const msg = previewMessages.find(m => m.uuid === uuid)}
					{#if msg}
						{@const srcIdx = msg.sourceSessionIndex ?? 0}
						{@const enabled = enabledMessages.has(uuid)}
						<div class="flex items-center gap-2 px-3 py-2 rounded-lg border transition-all
							{enabled
								? `border-l-2 ${sessionColors[srcIdx % sessionColors.length]}`
								: 'border border-zinc-800/50 opacity-40'}">

							<input
								type="checkbox"
								checked={enabled}
								onchange={() => toggleMessage(uuid)}
								class="accent-indigo-500 shrink-0"
							/>

							<div class="w-3 h-3 rounded-full shrink-0 {sessionDotColors[srcIdx % sessionDotColors.length]}"></div>

							<div class="flex-1 min-w-0">
								<span class="text-xs font-medium {msg.role === 'user' ? 'text-blue-400' : 'text-zinc-400'}">
									{msg.role === 'user' ? 'User' : 'Assistant'}
								</span>
								<span class="text-xs text-zinc-500 ml-2 truncate">{getMessageText(msg)}</span>
							</div>

							<!-- Reorder buttons -->
							<div class="flex gap-0.5 shrink-0">
								<button
									onclick={() => moveMessage(uuid, -1)}
									disabled={i === 0}
									class="p-1 text-zinc-600 hover:text-zinc-300 disabled:opacity-20 disabled:cursor-not-allowed"
									aria-label="Move up"
								>
									<svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
										<path d="M5 15l7-7 7 7" />
									</svg>
								</button>
								<button
									onclick={() => moveMessage(uuid, 1)}
									disabled={i === messageOrder.length - 1}
									class="p-1 text-zinc-600 hover:text-zinc-300 disabled:opacity-20 disabled:cursor-not-allowed"
									aria-label="Move down"
								>
									<svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
										<path d="M19 9l-7 7-7-7" />
									</svg>
								</button>
							</div>
						</div>
					{/if}
				{/each}
			</div>
		</div>

	<!-- Step 4: Save -->
	{:else if step === 4}
		<div class="max-w-lg mx-auto">
			<div class="bg-zinc-900 rounded-lg border border-zinc-800 p-6 space-y-4">
				<div>
					<label for="combo-name" class="block text-sm font-medium text-zinc-300 mb-1">Name *</label>
					<input
						id="combo-name"
						type="text"
						bind:value={combinationName}
						placeholder="e.g. Full feature build session"
						class="w-full px-4 py-2 text-sm bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-indigo-500 transition-colors"
					/>
				</div>

				<div>
					<label for="combo-desc" class="block text-sm font-medium text-zinc-300 mb-1">Description</label>
					<textarea
						id="combo-desc"
						bind:value={combinationDescription}
						placeholder="Optional description..."
						rows="3"
						class="w-full px-4 py-2 text-sm bg-zinc-950 border border-zinc-800 rounded-lg text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-indigo-500 transition-colors resize-none"
					></textarea>
				</div>

				<div class="text-sm text-zinc-500 space-y-1">
					<div>Sessions: {selectedIds.size}</div>
					<div>Messages: {enabledCount}</div>
					<div>Estimated tokens: ~{formatTokens(enabledTokenEstimate())}</div>
				</div>

				{#if saveError}
					<div class="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
						{saveError}
					</div>
				{/if}
			</div>
		</div>
	{/if}

	<!-- Navigation -->
	<div class="flex items-center justify-between mt-6 pt-4 border-t border-zinc-800">
		<div>
			{#if step > 1}
				<button
					onclick={prevStep}
					class="px-4 py-2 text-sm font-medium text-zinc-400 hover:text-zinc-200 transition-colors"
				>
					Back
				</button>
			{/if}
		</div>
		<div>
			{#if step < 4}
				<button
					onclick={nextStep}
					disabled={step === 1 && !canProceed}
					class="px-5 py-2 text-sm font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
				>
					{step === 1 ? `Next (${selectedCount} selected)` : 'Next'}
				</button>
			{:else}
				<button
					onclick={saveCombination}
					disabled={isSaving || !combinationName.trim()}
					class="px-5 py-2 text-sm font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
				>
					{isSaving ? 'Saving...' : 'Save Combination'}
				</button>
			{/if}
		</div>
	</div>
</div>
