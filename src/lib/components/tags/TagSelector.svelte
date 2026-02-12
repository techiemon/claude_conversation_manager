<script lang="ts">
	import type { Tag } from '$lib/types/index.js';
	import TagBadge from './TagBadge.svelte';

	let { availableTags, selectedTags, onchange }: {
		availableTags: Tag[];
		selectedTags: Tag[];
		onchange: (tags: Tag[]) => void;
	} = $props();

	let isOpen = $state(false);
	let searchText = $state('');
	let dropdownEl: HTMLDivElement | undefined = $state();

	let selectedIds = $derived(new Set(selectedTags.map((t) => t.id)));

	let filteredTags = $derived(
		availableTags.filter(
			(t) => t.name.toLowerCase().includes(searchText.toLowerCase())
		)
	);

	let canCreate = $derived(
		searchText.trim().length > 0 &&
		!availableTags.some((t) => t.name.toLowerCase() === searchText.trim().toLowerCase())
	);

	function toggleTag(tag: Tag) {
		if (selectedIds.has(tag.id)) {
			onchange(selectedTags.filter((t) => t.id !== tag.id));
		} else {
			onchange([...selectedTags, tag]);
		}
	}

	async function createAndSelect() {
		const name = searchText.trim();
		if (!name) return;

		try {
			const res = await fetch('/api/tags', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ name })
			});
			if (res.ok) {
				const newTag: Tag = await res.json();
				availableTags = [...availableTags, newTag];
				onchange([...selectedTags, newTag]);
				searchText = '';
			}
		} catch (err) {
			console.error('Failed to create tag:', err);
		}
	}

	function handleClickOutside(e: MouseEvent) {
		if (dropdownEl && !dropdownEl.contains(e.target as Node)) {
			isOpen = false;
		}
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape') {
			isOpen = false;
		}
	}
</script>

<svelte:window onclick={handleClickOutside} onkeydown={handleKeydown} />

<div class="relative" bind:this={dropdownEl}>
	<!-- Selected tags display + trigger -->
	<button
		type="button"
		onclick={() => { isOpen = !isOpen; }}
		class="flex items-center gap-1.5 flex-wrap min-h-[36px] w-full px-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-sm text-zinc-100 text-left hover:border-zinc-600 transition-colors"
	>
		{#if selectedTags.length === 0}
			<span class="text-zinc-500">Select tags...</span>
		{:else}
			{#each selectedTags as tag (tag.id)}
				<TagBadge {tag} removable onremove={() => toggleTag(tag)} />
			{/each}
		{/if}
	</button>

	<!-- Dropdown -->
	{#if isOpen}
		<div class="absolute top-full left-0 mt-1 w-full bg-zinc-900 border border-zinc-700 rounded-lg shadow-xl z-50 overflow-hidden">
			<!-- Search input -->
			<div class="p-2 border-b border-zinc-800">
				<input
					type="text"
					bind:value={searchText}
					placeholder="Search or create tag..."
					class="w-full px-2 py-1.5 bg-zinc-800 border border-zinc-700 rounded text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-zinc-500"
				/>
			</div>

			<!-- Tag list -->
			<div class="max-h-48 overflow-y-auto">
				{#each filteredTags as tag (tag.id)}
					<button
						type="button"
						onclick={() => toggleTag(tag)}
						class="flex items-center gap-2 w-full px-3 py-2 text-sm text-left hover:bg-zinc-800 transition-colors"
					>
						<span
							class="w-3 h-3 rounded-full shrink-0"
							style="background-color: {tag.color};"
						></span>
						<span class="text-zinc-200 flex-1">{tag.name}</span>
						{#if selectedIds.has(tag.id)}
							<svg class="w-4 h-4 text-indigo-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
								<path d="M5 13l4 4L19 7" />
							</svg>
						{/if}
					</button>
				{/each}

				{#if filteredTags.length === 0 && !canCreate}
					<div class="px-3 py-3 text-sm text-zinc-500 text-center">No tags found</div>
				{/if}

				{#if canCreate}
					<button
						type="button"
						onclick={createAndSelect}
						class="flex items-center gap-2 w-full px-3 py-2 text-sm text-left text-indigo-400 hover:bg-zinc-800 border-t border-zinc-800 transition-colors"
					>
						<svg class="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
							<path d="M12 4v16m8-8H4" />
						</svg>
						Create "{searchText.trim()}"
					</button>
				{/if}
			</div>
		</div>
	{/if}
</div>
