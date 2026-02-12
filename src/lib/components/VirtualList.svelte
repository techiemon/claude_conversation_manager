<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		items,
		itemHeight = 48,
		containerHeight = 600,
		overscan = 5,
		children
	}: {
		items: unknown[];
		itemHeight?: number;
		containerHeight?: number;
		overscan?: number;
		children: Snippet<[{ item: unknown; index: number }]>;
	} = $props();

	let scrollTop = $state(0);
	let containerEl: HTMLDivElement | undefined = $state();

	let totalHeight = $derived(items.length * itemHeight);
	let startIndex = $derived(Math.max(0, Math.floor(scrollTop / itemHeight) - overscan));
	let endIndex = $derived(
		Math.min(
			items.length,
			Math.ceil((scrollTop + containerHeight) / itemHeight) + overscan
		)
	);
	let visibleItems = $derived(
		items.slice(startIndex, endIndex).map((item, i) => ({
			item,
			index: startIndex + i,
			offset: (startIndex + i) * itemHeight
		}))
	);

	function handleScroll() {
		if (containerEl) {
			scrollTop = containerEl.scrollTop;
		}
	}
</script>

<div
	bind:this={containerEl}
	onscroll={handleScroll}
	class="overflow-y-auto"
	style="height: {containerHeight}px;"
>
	<div style="height: {totalHeight}px; position: relative;">
		{#each visibleItems as { item, index, offset } (index)}
			<div style="position: absolute; top: {offset}px; width: 100%; height: {itemHeight}px;">
				{@render children({ item, index })}
			</div>
		{/each}
	</div>
</div>
