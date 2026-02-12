<script lang="ts">
	let { text }: { text: string } = $props();

	// Parse text into segments: plain text and code blocks
	interface Segment {
		type: 'text' | 'code';
		content: string;
		language?: string;
	}

	let segments = $derived(parseSegments(text));
	let copiedIndex = $state<number | null>(null);

	function parseSegments(input: string): Segment[] {
		const result: Segment[] = [];
		const codeBlockRegex = /```(\w*)\n([\s\S]*?)```/g;
		let lastIndex = 0;
		let match: RegExpExecArray | null;

		while ((match = codeBlockRegex.exec(input)) !== null) {
			// Text before the code block
			if (match.index > lastIndex) {
				const textBefore = input.slice(lastIndex, match.index);
				if (textBefore.trim()) {
					result.push({ type: 'text', content: textBefore });
				}
			}
			result.push({
				type: 'code',
				language: match[1] || undefined,
				content: match[2]
			});
			lastIndex = match.index + match[0].length;
		}

		// Remaining text after last code block
		if (lastIndex < input.length) {
			const remaining = input.slice(lastIndex);
			if (remaining.trim()) {
				result.push({ type: 'text', content: remaining });
			}
		}

		return result;
	}

	async function copyCode(code: string, index: number) {
		try {
			await navigator.clipboard.writeText(code);
			copiedIndex = index;
			setTimeout(() => { copiedIndex = null; }, 2000);
		} catch {
			// Fallback silently
		}
	}

	let highlightedCache = $state<Map<number, string>>(new Map());

	// Dynamically highlight code blocks
	$effect(() => {
		for (let i = 0; i < segments.length; i++) {
			const seg = segments[i];
			if (seg.type === 'code' && seg.language && !highlightedCache.has(i)) {
				const idx = i;
				const lang = seg.language;
				const code = seg.content;
				import('highlight.js/lib/common').then((mod) => {
					const hljs = mod.default;
					try {
						const result = hljs.highlight(code, { language: lang });
						highlightedCache = new Map(highlightedCache).set(idx, result.value);
					} catch {
						// Language not supported, skip
					}
				});
			}
		}
	});
</script>

{#each segments as segment, i}
	{#if segment.type === 'text'}
		<div class="text-sm text-zinc-200 whitespace-pre-wrap break-words leading-relaxed">{segment.content}</div>
	{:else}
		<div class="relative group my-2">
			{#if segment.language}
				<div class="flex items-center justify-between px-3 py-1 bg-zinc-900 border border-zinc-700 border-b-0 rounded-t text-xs text-zinc-500">
					<span>{segment.language}</span>
					<button
						onclick={() => copyCode(segment.content, i)}
						class="text-zinc-500 hover:text-zinc-300 transition-colors"
					>
						{copiedIndex === i ? 'Copied!' : 'Copy'}
					</button>
				</div>
			{/if}
			<div class="relative">
				{#if !segment.language}
					<button
						onclick={() => copyCode(segment.content, i)}
						class="absolute top-2 right-2 text-xs text-zinc-500 hover:text-zinc-300 opacity-0 group-hover:opacity-100 transition-opacity"
					>
						{copiedIndex === i ? 'Copied!' : 'Copy'}
					</button>
				{/if}
				<pre class="bg-zinc-900 border border-zinc-700 {segment.language ? 'rounded-b' : 'rounded'} px-4 py-3 overflow-x-auto text-sm"><code>{#if highlightedCache.has(i)}{@html highlightedCache.get(i)}{:else}{segment.content}{/if}</code></pre>
			</div>
		</div>
	{/if}
{/each}
