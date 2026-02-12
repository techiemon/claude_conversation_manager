<script lang="ts">
	let { name, input, id }: {
		name: string;
		input: Record<string, unknown>;
		id: string;
	} = $props();

	let expanded = $state(false);

	const TOOL_ICONS: Record<string, string> = {
		Read: 'M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253',
		Write: 'M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10',
		Edit: 'M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10',
		Bash: 'M6.75 7.5l3 2.25-3 2.25m4.5 0h3m-9 8.25h13.5A2.25 2.25 0 0021 18V6a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 6v12a2.25 2.25 0 002.25 2.25z',
		Glob: 'M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z',
		Grep: 'M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z',
		WebSearch: 'M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 013 12c0-1.605.42-3.113 1.157-4.418',
		WebFetch: 'M13.19 8.688a4.5 4.5 0 011.242 7.244l-4.5 4.5a4.5 4.5 0 01-6.364-6.364l1.757-1.757m9.86-2.94a4.5 4.5 0 00-1.242-7.244l4.5-4.5a4.5 4.5 0 016.364 6.364l-1.757 1.757'
	};

	let iconPath = $derived(TOOL_ICONS[name] ?? 'M11.42 15.17l-5.384-5.383M15.75 3.98l4.27 4.27M21 12a9 9 0 11-18 0 9 9 0 0118 0z');

	function getSummary(): string {
		if (typeof input.command === 'string') return input.command.slice(0, 100);
		if (typeof input.file_path === 'string') return input.file_path;
		if (typeof input.pattern === 'string') return input.pattern;
		if (typeof input.query === 'string') return input.query.slice(0, 100);
		if (typeof input.url === 'string') return input.url;
		return '';
	}
</script>

<div class="border border-zinc-800 rounded-lg overflow-hidden">
	<button
		onclick={() => expanded = !expanded}
		class="w-full flex items-center gap-2 px-3 py-2 text-left bg-zinc-800/30 hover:bg-zinc-800/50 transition-colors"
	>
		<svg
			class="w-3 h-3 text-zinc-500 transition-transform shrink-0 {expanded ? 'rotate-90' : ''}"
			fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"
		>
			<path d="M9 5l7 7-7 7" />
		</svg>
		<svg class="w-4 h-4 text-zinc-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
			<path d={iconPath} />
		</svg>
		<span class="text-xs font-medium text-zinc-400">{name}</span>
		{#if !expanded}
			<span class="text-xs text-zinc-600 truncate ml-1">{getSummary()}</span>
		{/if}
	</button>

	{#if expanded}
		<div class="px-3 py-2 bg-zinc-900/50 border-t border-zinc-800">
			<pre class="text-xs text-zinc-400 whitespace-pre-wrap break-words overflow-x-auto">{JSON.stringify(input, null, 2)}</pre>
		</div>
	{/if}
</div>
