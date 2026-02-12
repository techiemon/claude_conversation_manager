<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';

	let { stats }: {
		stats: { total: number; totalTokens: number };
	} = $props();

	let searchText = $state(page.url?.searchParams.get('search') ?? '');
	let isReindexing = $state(false);

	function handleSearch(e: Event) {
		e.preventDefault();
		const params = new URLSearchParams(page.url.searchParams);
		if (searchText.trim()) {
			params.set('search', searchText.trim());
		} else {
			params.delete('search');
		}
		params.delete('page');
		goto(`/?${params.toString()}`);
	}

	async function triggerReindex() {
		isReindexing = true;
		try {
			await fetch('/api/index', { method: 'POST' });
			// Reload the page to pick up new data
			window.location.reload();
		} catch (err) {
			console.error('Reindex failed:', err);
		} finally {
			isReindexing = false;
		}
	}

	function formatTokenCount(tokens: number): string {
		if (tokens >= 1_000_000) return `${(tokens / 1_000_000).toFixed(1)}M`;
		if (tokens >= 1_000) return `${(tokens / 1_000).toFixed(1)}K`;
		return String(tokens);
	}
</script>

<header class="sticky top-0 z-10 flex items-center gap-4 px-6 py-3 border-b border-zinc-800 bg-zinc-950/80 backdrop-blur-sm">
	<!-- Search -->
	<form onsubmit={handleSearch} class="flex-1 max-w-xl">
		<div class="relative">
			<svg class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
				<circle cx="11" cy="11" r="8" />
				<line x1="21" y1="21" x2="16.65" y2="16.65" />
			</svg>
			<input
				type="text"
				bind:value={searchText}
				placeholder="Search conversations..."
				class="w-full pl-10 pr-4 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-zinc-600 focus:ring-1 focus:ring-zinc-600 transition-colors"
			/>
		</div>
	</form>

	<!-- Stats -->
	<div class="flex items-center gap-4 text-xs text-zinc-500">
		<span>{stats.total} sessions</span>
		<span>{formatTokenCount(stats.totalTokens)} tokens</span>
	</div>

	<!-- Reindex Button -->
	<button
		onclick={triggerReindex}
		disabled={isReindexing}
		class="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-300 bg-zinc-800 rounded-lg hover:bg-zinc-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
	>
		<svg class="w-3.5 h-3.5 {isReindexing ? 'animate-spin' : ''}" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
			<path d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
		</svg>
		{isReindexing ? 'Indexing...' : 'Reindex'}
	</button>

	<!-- Settings -->
	<a href="/settings" class="p-1.5 text-zinc-500 hover:text-zinc-300 transition-colors">
		<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
			<path d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.325.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.241-.438.613-.43.992a7.723 7.723 0 010 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.955.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.991a6.932 6.932 0 010-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.086.22-.128.332-.183.582-.495.644-.869l.214-1.28z" />
			<path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
		</svg>
	</a>
</header>
