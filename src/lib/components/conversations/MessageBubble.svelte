<script lang="ts">
	import type { ConversationMessage, ContentBlock } from '$lib/types/index.js';
	import { normalizeContent } from '$lib/utils/content.js';
	import ToolCallBlock from './ToolCallBlock.svelte';
	import ThinkingBlock from './ThinkingBlock.svelte';
	import CodeBlock from './CodeBlock.svelte';
	import SystemEvent from './SystemEvent.svelte';

	let { message }: { message: ConversationMessage } = $props();

	let blocks = $derived(normalizeContent(message.content));
	let isUser = $derived(message.role === 'user');
	let isToolResult = $derived(message.isToolResult ?? false);

	// For tool result messages, collapse by default
	let showToolResult = $state(false);
</script>

{#if isToolResult}
	<!-- Tool Result: collapsed by default -->
	<div class="ml-4">
		<button
			onclick={() => showToolResult = !showToolResult}
			class="flex items-center gap-1.5 text-xs text-zinc-600 hover:text-zinc-400 transition-colors py-1"
		>
			<svg
				class="w-3 h-3 transition-transform {showToolResult ? 'rotate-90' : ''}"
				fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"
			>
				<path d="M9 5l7 7-7 7" />
			</svg>
			Tool result
		</button>
		{#if showToolResult}
			<div class="mt-1 p-3 bg-zinc-900/50 rounded border border-zinc-800/50 text-xs text-zinc-500 overflow-x-auto">
				{#each blocks as block}
					{#if block.type === 'tool_result'}
						<pre class="whitespace-pre-wrap break-words">{typeof block.content === 'string' ? block.content : JSON.stringify(block.content, null, 2)}</pre>
					{:else if block.type === 'text'}
						<pre class="whitespace-pre-wrap break-words">{block.text}</pre>
					{/if}
				{/each}
			</div>
		{/if}
	</div>
{:else if isUser}
	<!-- User Message -->
	<div class="flex gap-3">
		<div class="shrink-0 w-8 h-8 rounded-full bg-blue-600/20 flex items-center justify-center">
			<svg class="w-4 h-4 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
				<path d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
			</svg>
		</div>
		<div class="flex-1 min-w-0">
			<div class="flex items-center gap-2 mb-1">
				<span class="text-sm font-medium text-blue-400">User</span>
				{#if message.timestamp}
					<span class="text-xs text-zinc-600">{message.timestamp}</span>
				{/if}
			</div>
			<div class="bg-blue-900/20 border border-blue-900/30 rounded-lg px-4 py-3">
				{#each blocks as block}
					{#if block.type === 'text'}
						<CodeBlock text={block.text} />
					{/if}
				{/each}
			</div>
		</div>
	</div>
{:else}
	<!-- Assistant Message -->
	<div class="flex gap-3">
		<div class="shrink-0 w-8 h-8 rounded-full bg-zinc-700/50 flex items-center justify-center">
			<svg class="w-4 h-4 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
				<path d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 014.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19.8 15.3M14.25 3.104c.251.023.501.05.75.082M19.8 15.3l-1.57.393A9.065 9.065 0 0112 15a9.065 9.065 0 00-6.23.693L5 14.5m14.8.8l1.402 1.402c1.232 1.232.65 3.318-1.067 3.611A48.309 48.309 0 0112 21c-2.773 0-5.491-.235-8.135-.687-1.718-.293-2.3-2.379-1.067-3.61L5 14.5" />
			</svg>
		</div>
		<div class="flex-1 min-w-0">
			<div class="flex items-center gap-2 mb-1">
				<span class="text-sm font-medium text-zinc-300">Assistant</span>
				{#if message.model}
					<span class="text-xs text-zinc-600">{message.model}</span>
				{/if}
			</div>
			<div class="space-y-2">
				{#each blocks as block}
					{#if block.type === 'text'}
						<div class="bg-zinc-800/50 border border-zinc-800 rounded-lg px-4 py-3 prose-content">
							<CodeBlock text={block.text} />
						</div>
					{:else if block.type === 'thinking'}
						<ThinkingBlock text={block.thinking} />
					{:else if block.type === 'tool_use'}
						<ToolCallBlock name={block.name} input={block.input} id={block.id} />
					{/if}
				{/each}
			</div>
		</div>
	</div>
{/if}
