<script lang="ts">
	import type { Tag } from '$lib/types/index.js';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { getProjectShortName } from '$lib/utils/path.js';
	import { relativeTime } from '$lib/utils/time.js';
	import TagBadge from '$lib/components/tags/TagBadge.svelte';

	let { data } = $props();

	let searchInput = $state(data.query);
	let selectedProject = $state(data.filters.project ?? '');
	let dateFrom = $state(data.filters.dateFrom ?? '');
	let dateTo = $state(data.filters.dateTo ?? '');
	let selectedTagIds = $state<Set<number>>(new Set(data.filters.tags ?? []));
	let showFilters = $state(
		!!(data.filters.project || data.filters.dateFrom || data.filters.dateTo || data.filters.tags?.length)
	);

	function buildSearchUrl(): string {
		const params = new URLSearchParams();
		if (searchInput.trim()) params.set('q', searchInput.trim());
		if (selectedProject) params.set('project', selectedProject);
		if (dateFrom) params.set('from', dateFrom);
		if (dateTo) params.set('to', dateTo);
		if (selectedTagIds.size > 0) params.set('tags', Array.from(selectedTagIds).join(','));
		const qs = params.toString();
		return qs ? `/search?${qs}` : '/search';
	}

	function executeSearch(e?: Event) {
		e?.preventDefault();
		goto(buildSearchUrl());
	}

	function clearFilters() {
		selectedProject = '';
		dateFrom = '';
		dateTo = '';
		selectedTagIds = new Set();
		executeSearch();
	}

	function toggleTagFilter(tagId: number) {
		const next = new Set(selectedTagIds);
		if (next.has(tagId)) {
			next.delete(tagId);
		} else {
			next.add(tagId);
		}
		selectedTagIds = next;
	}

	let hasActiveFilters = $derived(
		!!(selectedProject || dateFrom || dateTo || selectedTagIds.size > 0)
	);

	// Cmd+K shortcut to focus search
	function handleGlobalKeydown(e: KeyboardEvent) {
		if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
			e.preventDefault();
			const input = document.getElementById('search-input');
			if (input) input.focus();
		}
	}

	function formatTokens(n: number): string {
		if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
		if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
		return String(n);
	}
</script>

<svelte:window onkeydown={handleGlobalKeydown} />

<svelte:head>
	<title>{data.query ? `"${data.query}" - Search` : 'Search'} - CCM</title>
</svelte:head>

<div class="p-6 max-w-5xl mx-auto">
	<!-- Search header -->
	<div class="mb-6">
		<h1 class="text-2xl font-bold text-zinc-100 mb-4">Search Conversations</h1>

		<form onsubmit={executeSearch}>
			<div class="relative">
				<svg class="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
					<circle cx="11" cy="11" r="8" />
					<line x1="21" y1="21" x2="16.65" y2="16.65" />
				</svg>
				<input
					id="search-input"
					type="text"
					bind:value={searchInput}
					placeholder="Search full text of all conversations..."
					class="w-full pl-12 pr-24 py-3 bg-zinc-900 border border-zinc-800 rounded-xl text-base text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-colors"
				/>
				<div class="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
					<kbd class="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-xs text-zinc-500 bg-zinc-800 border border-zinc-700 rounded">
						<span class="text-xs">Cmd</span>+K
					</kbd>
					<button
						type="submit"
						class="px-4 py-1.5 text-sm font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-500 transition-colors"
					>
						Search
					</button>
				</div>
			</div>
		</form>
	</div>

	<!-- Filter toggle -->
	<div class="flex items-center gap-3 mb-4">
		<button
			type="button"
			onclick={() => { showFilters = !showFilters; }}
			class="flex items-center gap-1.5 text-sm text-zinc-400 hover:text-zinc-200 transition-colors"
		>
			<svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
				<path d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
			</svg>
			Filters
			{#if hasActiveFilters}
				<span class="w-2 h-2 rounded-full bg-indigo-500"></span>
			{/if}
		</button>
		{#if hasActiveFilters}
			<button
				type="button"
				onclick={clearFilters}
				class="text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
			>
				Clear all
			</button>
		{/if}
		{#if data.query}
			<span class="text-sm text-zinc-500 ml-auto">
				{data.results.length} result{data.results.length !== 1 ? 's' : ''}
			</span>
		{/if}
	</div>

	<!-- Filters panel -->
	{#if showFilters}
		<div class="bg-zinc-900 border border-zinc-800 rounded-lg p-4 mb-6 space-y-4">
			<div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
				<!-- Project filter -->
				<div>
					<label for="filter-project" class="block text-xs font-medium text-zinc-500 mb-1.5">Project</label>
					<select
						id="filter-project"
						bind:value={selectedProject}
						onchange={() => executeSearch()}
						class="w-full px-3 py-2 bg-zinc-800 border border-zinc-700 rounded-lg text-sm text-zinc-100 focus:outline-none focus:border-zinc-500"
					>
						<option value="">All projects</option>
						{#each data.projects as project}
							<option value={project.project_path}>
								{getProjectShortName(project.project_path)} ({project.count})
							</option>
						{/each}
					</select>
				</div>

				<!-- Date from -->
				<div>
					<label for="filter-from" class="block text-xs font-medium text-zinc-500 mb-1.5">From</label>
					<input
						id="filter-from"
						type="date"
						bind:value={dateFrom}
						onchange={() => executeSearch()}
						class="w-full px-3 py-2 bg-zinc-800 border border-zinc-700 rounded-lg text-sm text-zinc-100 focus:outline-none focus:border-zinc-500"
					/>
				</div>

				<!-- Date to -->
				<div>
					<label for="filter-to" class="block text-xs font-medium text-zinc-500 mb-1.5">To</label>
					<input
						id="filter-to"
						type="date"
						bind:value={dateTo}
						onchange={() => executeSearch()}
						class="w-full px-3 py-2 bg-zinc-800 border border-zinc-700 rounded-lg text-sm text-zinc-100 focus:outline-none focus:border-zinc-500"
					/>
				</div>
			</div>

			<!-- Tag filters -->
			{#if data.tags.length > 0}
				<div>
					<label class="block text-xs font-medium text-zinc-500 mb-1.5">Tags</label>
					<div class="flex flex-wrap gap-1.5">
						{#each data.tags as tag (tag.id)}
							<button
								type="button"
								onclick={() => { toggleTagFilter(tag.id); executeSearch(); }}
								class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium transition-all border
									{selectedTagIds.has(tag.id)
										? 'border-current opacity-100'
										: 'border-transparent opacity-60 hover:opacity-100'}"
								style="background-color: {tag.color}20; color: {tag.color};"
							>
								{#if selectedTagIds.has(tag.id)}
									<svg class="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="3">
										<path d="M5 13l4 4L19 7" />
									</svg>
								{/if}
								{tag.name}
							</button>
						{/each}
					</div>
				</div>
			{/if}
		</div>
	{/if}

	<!-- Results -->
	{#if data.query && data.results.length === 0}
		<div class="flex flex-col items-center justify-center py-16 text-zinc-500">
			<svg class="w-16 h-16 mb-4 text-zinc-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1">
				<circle cx="11" cy="11" r="8" />
				<line x1="21" y1="21" x2="16.65" y2="16.65" />
			</svg>
			<p class="text-lg font-medium mb-1">No results found</p>
			<p class="text-sm">Try different search terms or adjust your filters.</p>
		</div>
	{:else if !data.query}
		<div class="flex flex-col items-center justify-center py-16 text-zinc-500">
			<svg class="w-16 h-16 mb-4 text-zinc-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1">
				<circle cx="11" cy="11" r="8" />
				<line x1="21" y1="21" x2="16.65" y2="16.65" />
			</svg>
			<p class="text-lg font-medium mb-1">Full-text search</p>
			<p class="text-sm">Search through all your Claude conversation content.</p>
		</div>
	{:else}
		<div class="space-y-3">
			{#each data.results as result (result.id)}
				<a
					href="/conversations/{result.id}"
					class="block bg-zinc-900 border border-zinc-800 rounded-lg p-4 hover:border-zinc-700 hover:bg-zinc-900/80 transition-colors no-underline group"
				>
					<div class="flex items-start justify-between gap-3 mb-2">
						<div class="flex-1 min-w-0">
							<h3 class="text-sm font-medium text-zinc-200 truncate group-hover:text-zinc-100">
								{result.summary ?? result.first_prompt ?? 'Untitled'}
							</h3>
							<div class="flex items-center gap-2 mt-1">
								<span class="text-xs text-indigo-400 font-medium">
									{getProjectShortName(result.project_path)}
								</span>
								{#if result.git_branch}
									<span class="inline-flex items-center px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-500 font-mono text-xs">
										{result.git_branch}
									</span>
								{/if}
								<span class="text-xs text-zinc-500">{relativeTime(result.modified_at)}</span>
								<span class="text-xs text-zinc-600">{result.message_count} msgs</span>
								<span class="text-xs text-zinc-600">{formatTokens(result.total_tokens)} tokens</span>
							</div>
						</div>
						{#if result.is_starred}
							<span class="text-yellow-500 text-sm shrink-0">&#9733;</span>
						{/if}
					</div>

					<!-- Snippet with FTS highlighting -->
					<div class="text-sm text-zinc-400 leading-relaxed search-snippet">
						{@html result.snippet}
					</div>
				</a>
			{/each}
		</div>
	{/if}
</div>

<style>
	.search-snippet :global(mark) {
		background-color: rgba(99, 102, 241, 0.3);
		color: #c7d2fe;
		padding: 0.1em 0.2em;
		border-radius: 2px;
	}
</style>
