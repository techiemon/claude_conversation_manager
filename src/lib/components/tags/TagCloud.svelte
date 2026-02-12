<script lang="ts">
	import type { Tag } from '$lib/types/index.js';

	let { tags }: {
		tags: Tag[];
	} = $props();
</script>

{#if tags.length > 0}
	<div class="flex flex-wrap gap-1.5">
		{#each tags as tag (tag.id)}
			<a
				href="/search?tags={tag.id}"
				class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium no-underline transition-all hover:scale-105"
				style="background-color: {tag.color}20; color: {tag.color};"
			>
				<span
					class="w-2 h-2 rounded-full shrink-0"
					style="background-color: {tag.color};"
				></span>
				{tag.name}
			</a>
		{/each}
	</div>
{:else}
	<div class="text-sm text-zinc-500 text-center py-4">No tags created yet</div>
{/if}
