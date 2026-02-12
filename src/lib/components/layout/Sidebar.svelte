<script lang="ts">
	import type { Tag } from '$lib/types/index.js';
	import { getProjectShortName } from '$lib/utils/path.js';
	import { page } from '$app/state';

	let { projects, tags }: {
		projects: { project_path: string; count: number }[];
		tags: Tag[];
	} = $props();

	let activeProject = $derived(
		page.url?.searchParams.get('project') ?? null
	);
</script>

<div class="flex flex-col h-full">
	<!-- App Title -->
	<div class="px-4 py-4 border-b border-zinc-800">
		<a href="/" class="flex items-center gap-2 text-zinc-100 no-underline">
			<span class="text-lg font-bold tracking-tight">CCM</span>
			<span class="text-xs text-zinc-500 font-medium">Conversation Manager</span>
		</a>
	</div>

	<!-- Projects -->
	<div class="flex-1 overflow-y-auto px-2 py-3">
		<div class="px-2 mb-2 text-xs font-semibold text-zinc-500 uppercase tracking-wider">Projects</div>

		<a
			href="/"
			class="flex items-center justify-between px-3 py-1.5 rounded text-sm no-underline transition-colors
				{activeProject === null ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50'}"
		>
			<span>All Conversations</span>
			<span class="text-xs text-zinc-500">
				{projects.reduce((sum, p) => sum + p.count, 0)}
			</span>
		</a>

		{#each projects as project}
			{@const shortName = getProjectShortName(project.project_path)}
			<a
				href="/?project={encodeURIComponent(project.project_path)}"
				class="flex items-center justify-between px-3 py-1.5 rounded text-sm no-underline transition-colors
					{activeProject === project.project_path ? 'bg-zinc-800 text-zinc-100' : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50'}"
				title={project.project_path}
			>
				<span class="truncate mr-2">{shortName}</span>
				<span class="text-xs text-zinc-500 shrink-0">{project.count}</span>
			</a>
		{/each}

		{#if projects.length === 0}
			<div class="px-3 py-4 text-sm text-zinc-500 text-center">
				No projects indexed yet
			</div>
		{/if}

		<!-- Navigation -->
		<div class="px-2 mt-6 mb-2 text-xs font-semibold text-zinc-500 uppercase tracking-wider">Tools</div>
		<a href="/search" class="flex items-center gap-2 px-3 py-1.5 rounded text-sm text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50 no-underline transition-colors">
			<svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
				<circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
			</svg>
			Search
		</a>
		<a href="/combine" class="flex items-center gap-2 px-3 py-1.5 rounded text-sm text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50 no-underline transition-colors">
			<svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
				<path d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
			</svg>
			Combine
		</a>
		<a href="/backups" class="flex items-center gap-2 px-3 py-1.5 rounded text-sm text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50 no-underline transition-colors">
			<svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
				<path d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
			</svg>
			Backups
		</a>

		<!-- Tags -->
		{#if tags.length > 0}
			<div class="px-2 mt-6 mb-2 text-xs font-semibold text-zinc-500 uppercase tracking-wider">Tags</div>
			<div class="flex flex-wrap gap-1.5 px-3">
				{#each tags as tag}
					<span
						class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium"
						style="background-color: {tag.color}20; color: {tag.color};"
					>
						{tag.name}
					</span>
				{/each}
			</div>
		{/if}
	</div>
</div>
