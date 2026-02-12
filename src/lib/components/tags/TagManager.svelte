<script lang="ts">
	import type { Tag } from '$lib/types/index.js';

	let { tags: initialTags }: {
		tags: Tag[];
	} = $props();

	let tags = $state<Tag[]>(initialTags);
	let newName = $state('');
	let newColor = $state('#6366f1');
	let editingId = $state<number | null>(null);
	let editName = $state('');
	let editColor = $state('');
	let isCreating = $state(false);

	const presetColors = [
		'#6366f1', '#8b5cf6', '#ec4899', '#ef4444',
		'#f97316', '#eab308', '#22c55e', '#06b6d4'
	];

	async function createTag() {
		const name = newName.trim();
		if (!name || isCreating) return;
		isCreating = true;

		try {
			const res = await fetch('/api/tags', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ name, color: newColor })
			});
			if (res.ok) {
				const tag: Tag = await res.json();
				tags = [...tags, tag];
				newName = '';
			}
		} catch (err) {
			console.error('Failed to create tag:', err);
		} finally {
			isCreating = false;
		}
	}

	async function removeTag(id: number) {
		try {
			const res = await fetch(`/api/tags/${id}`, { method: 'DELETE' });
			if (res.ok) {
				tags = tags.filter((t) => t.id !== id);
			}
		} catch (err) {
			console.error('Failed to delete tag:', err);
		}
	}

	function startEdit(tag: Tag) {
		editingId = tag.id;
		editName = tag.name;
		editColor = tag.color;
	}

	function cancelEdit() {
		editingId = null;
		editName = '';
		editColor = '';
	}

	function saveEdit() {
		if (!editingId) return;
		// For now, update locally (no PATCH endpoint for tags in the spec)
		tags = tags.map((t) =>
			t.id === editingId ? { ...t, name: editName.trim() || t.name, color: editColor || t.color } : t
		);
		cancelEdit();
	}
</script>

<div class="space-y-4">
	<!-- Create new tag -->
	<form
		onsubmit={(e) => { e.preventDefault(); createTag(); }}
		class="flex items-center gap-2"
	>
		<input
			type="text"
			bind:value={newName}
			placeholder="New tag name..."
			class="flex-1 px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-zinc-600"
		/>
		<div class="flex items-center gap-1">
			{#each presetColors as color}
				<button
					type="button"
					onclick={() => { newColor = color; }}
					class="w-5 h-5 rounded-full border-2 transition-transform hover:scale-110 {newColor === color ? 'border-white scale-110' : 'border-transparent'}"
					style="background-color: {color};"
					aria-label="Select color {color}"
				></button>
			{/each}
		</div>
		<button
			type="submit"
			disabled={!newName.trim() || isCreating}
			class="px-4 py-2 text-sm font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
		>
			Add
		</button>
	</form>

	<!-- Tag list -->
	{#if tags.length === 0}
		<div class="text-center py-8 text-zinc-500 text-sm">
			No tags yet. Create one above.
		</div>
	{:else}
		<div class="space-y-1">
			{#each tags as tag (tag.id)}
				<div class="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-zinc-800/50 group transition-colors">
					{#if editingId === tag.id}
						<!-- Editing mode -->
						<div class="flex items-center gap-1">
							{#each presetColors as color}
								<button
									type="button"
									onclick={() => { editColor = color; }}
									class="w-4 h-4 rounded-full border-2 transition-transform hover:scale-110 {editColor === color ? 'border-white scale-110' : 'border-transparent'}"
									style="background-color: {color};"
								></button>
							{/each}
						</div>
						<input
							type="text"
							bind:value={editName}
							class="flex-1 px-2 py-1 bg-zinc-800 border border-zinc-700 rounded text-sm text-zinc-100 focus:outline-none focus:border-zinc-500"
							onkeydown={(e) => { if (e.key === 'Enter') saveEdit(); if (e.key === 'Escape') cancelEdit(); }}
						/>
						<button
							type="button"
							onclick={saveEdit}
							class="text-xs text-green-400 hover:text-green-300 transition-colors"
						>
							Save
						</button>
						<button
							type="button"
							onclick={cancelEdit}
							class="text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
						>
							Cancel
						</button>
					{:else}
						<!-- Display mode -->
						<span
							class="w-3 h-3 rounded-full shrink-0"
							style="background-color: {tag.color};"
						></span>
						<span class="flex-1 text-sm text-zinc-200">{tag.name}</span>
						<button
							type="button"
							onclick={() => startEdit(tag)}
							class="text-xs text-zinc-500 hover:text-zinc-300 opacity-0 group-hover:opacity-100 transition-all"
						>
							Edit
						</button>
						<button
							type="button"
							onclick={() => removeTag(tag.id)}
							class="text-xs text-red-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all"
						>
							Delete
						</button>
					{/if}
				</div>
			{/each}
		</div>
	{/if}
</div>
