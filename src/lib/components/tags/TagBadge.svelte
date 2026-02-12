<script lang="ts">
	import type { Tag } from '$lib/types/index.js';

	let { tag, removable = false, onremove }: {
		tag: Tag;
		removable?: boolean;
		onremove?: () => void;
	} = $props();
</script>

<span
	class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium transition-colors"
	style="background-color: {tag.color}20; color: {tag.color};"
>
	{tag.name}
	{#if removable && onremove}
		<button
			type="button"
			onclick={(e) => { e.stopPropagation(); onremove?.(); }}
			class="ml-0.5 rounded-full p-0.5 hover:bg-white/10 transition-colors"
			aria-label="Remove tag {tag.name}"
		>
			<svg class="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
				<path d="M6 18L18 6M6 6l12 12" />
			</svg>
		</button>
	{/if}
</span>
