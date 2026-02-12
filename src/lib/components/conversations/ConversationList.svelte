<script lang="ts">
	import type { Session } from '$lib/types/index.js';
	import { getProjectShortName } from '$lib/utils/path.js';
	import { relativeTime, formatDuration } from '$lib/utils/time.js';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';

	let { sessions, total, currentPage, limit }: {
		sessions: Session[];
		total: number;
		currentPage: number;
		limit: number;
	} = $props();

	let totalPages = $derived(Math.ceil(total / limit));

	let currentSort = $derived(page.url?.searchParams.get('sort') ?? 'modified_at');
	let currentOrder = $derived(page.url?.searchParams.get('order') ?? 'desc');

	function sortBy(column: string) {
		const params = new URLSearchParams(page.url.searchParams);
		if (currentSort === column) {
			params.set('order', currentOrder === 'desc' ? 'asc' : 'desc');
		} else {
			params.set('sort', column);
			params.set('order', 'desc');
		}
		params.delete('page');
		goto(`/?${params.toString()}`);
	}

	function goToPage(p: number) {
		const params = new URLSearchParams(page.url.searchParams);
		if (p > 1) {
			params.set('page', String(p));
		} else {
			params.delete('page');
		}
		goto(`/?${params.toString()}`);
	}

	function sortIndicator(column: string): string {
		if (currentSort !== column) return '';
		return currentOrder === 'desc' ? ' \u2193' : ' \u2191';
	}

	function formatTokens(tokens: number): string {
		if (tokens >= 1_000_000) return `${(tokens / 1_000_000).toFixed(1)}M`;
		if (tokens >= 1_000) return `${(tokens / 1_000).toFixed(1)}K`;
		return String(tokens);
	}

	function getDisplayText(session: Session): string {
		if (session.summary) return session.summary;
		if (session.first_prompt) return session.first_prompt;
		return 'No summary available';
	}
</script>

{#if sessions.length === 0}
	<div class="flex flex-col items-center justify-center py-20 text-zinc-500">
		<svg class="w-16 h-16 mb-4 text-zinc-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1">
			<path d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
		</svg>
		<p class="text-lg font-medium mb-1">No conversations found</p>
		<p class="text-sm">Click <strong>Reindex</strong> to scan your Claude projects.</p>
	</div>
{:else}
	<div class="overflow-x-auto">
		<table class="w-full text-sm">
			<thead>
				<tr class="border-b border-zinc-800 text-left text-xs text-zinc-500 uppercase tracking-wider">
					<th class="px-4 py-3 font-medium w-8"></th>
					<th
						class="px-4 py-3 font-medium cursor-pointer hover:text-zinc-300 transition-colors"
						onclick={() => sortBy('project_path')}
					>
						Project{sortIndicator('project_path')}
					</th>
					<th class="px-4 py-3 font-medium">Summary</th>
					<th
						class="px-4 py-3 font-medium cursor-pointer hover:text-zinc-300 transition-colors whitespace-nowrap"
						onclick={() => sortBy('modified_at')}
					>
						Date{sortIndicator('modified_at')}
					</th>
					<th
						class="px-4 py-3 font-medium cursor-pointer hover:text-zinc-300 transition-colors text-right whitespace-nowrap"
						onclick={() => sortBy('message_count')}
					>
						Msgs{sortIndicator('message_count')}
					</th>
					<th
						class="px-4 py-3 font-medium cursor-pointer hover:text-zinc-300 transition-colors text-right whitespace-nowrap"
						onclick={() => sortBy('total_tokens')}
					>
						Tokens{sortIndicator('total_tokens')}
					</th>
					<th
						class="px-4 py-3 font-medium cursor-pointer hover:text-zinc-300 transition-colors whitespace-nowrap"
						onclick={() => sortBy('model')}
					>
						Model{sortIndicator('model')}
					</th>
					<th class="px-4 py-3 font-medium whitespace-nowrap">Branch</th>
				</tr>
			</thead>
			<tbody>
				{#each sessions as session, i}
					<tr
						class="border-b border-zinc-800/50 hover:bg-zinc-900/50 transition-colors cursor-pointer
							{i % 2 === 0 ? 'bg-transparent' : 'bg-zinc-900/20'}"
						onclick={() => goto(`/conversations/${session.id}`)}
					>
						<!-- Star -->
						<td class="px-4 py-3 text-center">
							{#if session.is_starred}
								<span class="text-yellow-500 text-xs">&#9733;</span>
							{/if}
						</td>

						<!-- Project -->
						<td class="px-4 py-3">
							<span class="text-indigo-400 font-medium text-xs">
								{getProjectShortName(session.project_path)}
							</span>
						</td>

						<!-- Summary -->
						<td class="px-4 py-3 max-w-md">
							<div class="truncate text-zinc-200">
								{getDisplayText(session)}
							</div>
							{#if session.label}
								<span class="inline-block mt-1 px-1.5 py-0.5 text-xs rounded bg-indigo-500/20 text-indigo-300">
									{session.label}
								</span>
							{/if}
						</td>

						<!-- Date -->
						<td class="px-4 py-3 text-zinc-400 whitespace-nowrap text-xs">
							{relativeTime(session.modified_at)}
						</td>

						<!-- Messages -->
						<td class="px-4 py-3 text-right text-zinc-400 tabular-nums">
							{session.message_count}
						</td>

						<!-- Tokens -->
						<td class="px-4 py-3 text-right text-zinc-400 tabular-nums">
							{formatTokens(session.total_tokens)}
						</td>

						<!-- Model -->
						<td class="px-4 py-3 text-zinc-500 text-xs">
							{session.model ?? ''}
						</td>

						<!-- Branch -->
						<td class="px-4 py-3 text-zinc-500 text-xs">
							{#if session.git_branch}
								<span class="inline-flex items-center px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400 font-mono text-xs">
									{session.git_branch}
								</span>
							{/if}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>

	<!-- Pagination -->
	{#if totalPages > 1}
		<div class="flex items-center justify-between px-4 py-3 border-t border-zinc-800">
			<div class="text-xs text-zinc-500">
				Showing {(currentPage - 1) * limit + 1}-{Math.min(currentPage * limit, total)} of {total}
			</div>
			<div class="flex items-center gap-1">
				<button
					onclick={() => goToPage(currentPage - 1)}
					disabled={currentPage <= 1}
					class="px-3 py-1 text-xs rounded bg-zinc-800 text-zinc-300 hover:bg-zinc-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
				>
					Prev
				</button>
				{#each Array.from({ length: totalPages }, (_, i) => i + 1) as p}
					{#if p === 1 || p === totalPages || (p >= currentPage - 2 && p <= currentPage + 2)}
						<button
							onclick={() => goToPage(p)}
							class="px-3 py-1 text-xs rounded transition-colors
								{p === currentPage ? 'bg-indigo-600 text-white' : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'}"
						>
							{p}
						</button>
					{:else if p === currentPage - 3 || p === currentPage + 3}
						<span class="px-1 text-zinc-600">...</span>
					{/if}
				{/each}
				<button
					onclick={() => goToPage(currentPage + 1)}
					disabled={currentPage >= totalPages}
					class="px-3 py-1 text-xs rounded bg-zinc-800 text-zinc-300 hover:bg-zinc-700 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
				>
					Next
				</button>
			</div>
		</div>
	{/if}
{/if}
