<script lang="ts">
	let { text }: { text: string } = $props();

	let expanded = $state(false);

	let preview = $derived(text.length > 100 ? text.slice(0, 100) + '...' : text);
</script>

<div class="border border-zinc-800/50 rounded-lg overflow-hidden">
	<button
		onclick={() => expanded = !expanded}
		class="w-full flex items-center gap-2 px-3 py-2 text-left bg-zinc-800/20 hover:bg-zinc-800/30 transition-colors"
	>
		<svg
			class="w-3 h-3 text-zinc-600 transition-transform shrink-0 {expanded ? 'rotate-90' : ''}"
			fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"
		>
			<path d="M9 5l7 7-7 7" />
		</svg>
		<span class="text-xs font-medium text-zinc-500 italic">Thinking</span>
		{#if !expanded}
			<span class="text-xs text-zinc-600 truncate italic">{preview}</span>
		{/if}
	</button>

	{#if expanded}
		<div class="px-4 py-3 border-t border-zinc-800/50">
			<p class="text-sm text-zinc-500 italic whitespace-pre-wrap break-words leading-relaxed">{text}</p>
		</div>
	{/if}
</div>
