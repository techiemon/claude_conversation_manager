<script lang="ts">
	let { type, data }: {
		type: string;
		data?: Record<string, unknown>;
	} = $props();

	let expanded = $state(false);
</script>

<div class="flex items-center gap-2 py-1">
	<button
		onclick={() => expanded = !expanded}
		class="flex items-center gap-1.5 text-xs text-zinc-600 hover:text-zinc-400 transition-colors"
	>
		<svg
			class="w-3 h-3 transition-transform {expanded ? 'rotate-90' : ''}"
			fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"
		>
			<path d="M9 5l7 7-7 7" />
		</svg>
		<span class="italic">{type}</span>
	</button>
</div>

{#if expanded && data}
	<div class="ml-5 p-2 bg-zinc-900/30 rounded border border-zinc-800/50 text-xs text-zinc-600 overflow-x-auto">
		<pre class="whitespace-pre-wrap break-words">{JSON.stringify(data, null, 2)}</pre>
	</div>
{/if}
