<script lang="ts">
	import type { ExportFormat } from '$lib/types/index.js';
	import { estimateTokens } from '$lib/utils/tokens.js';

	let {
		open = false,
		sessionId = '',
		sessionSummary = '',
		onclose = () => {}
	}: {
		open: boolean;
		sessionId: string;
		sessionSummary: string;
		onclose: () => void;
	} = $props();

	const formats: { value: ExportFormat; label: string; description: string; icon: string }[] = [
		{
			value: 'compact_summary',
			label: 'Compact Summary',
			description: 'Structured summary with decisions, code changes, commands',
			icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z'
		},
		{
			value: 'condensed_jsonl',
			label: 'Condensed JSONL',
			description: 'Stripped-down conversation without tool noise',
			icon: 'M4 7v10c0 2 1 3 3 3h10c2 0 3-1 3-3V7c0-2-1-3-3-3H7C5 4 4 5 4 7zm4 2h8m-8 3h8m-8 3h5'
		},
		{
			value: 'memory_file',
			label: 'Memory File',
			description: 'Compatible with Claude\'s memory/ directory',
			icon: 'M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z'
		},
		{
			value: 'clipboard',
			label: 'Clipboard Context',
			description: 'Copy optimized context for a new Claude session',
			icon: 'M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3'
		}
	];

	let selectedFormat = $state<ExportFormat>('compact_summary');
	let preview = $state('');
	let isLoading = $state(false);
	let isCopied = $state(false);
	let previewTokens = $derived(estimateTokens(preview));

	async function loadPreview() {
		if (!sessionId) return;
		isLoading = true;
		preview = '';
		try {
			if (selectedFormat === 'clipboard') {
				const res = await fetch(`/api/conversations/${sessionId}/export?format=${selectedFormat}`);
				if (res.ok) {
					const data = await res.json();
					preview = data.content;
				}
			} else {
				const res = await fetch(`/api/conversations/${sessionId}/export?format=${selectedFormat}`);
				if (res.ok) {
					preview = await res.text();
				}
			}
		} catch (err) {
			preview = 'Failed to generate preview.';
		} finally {
			isLoading = false;
		}
	}

	$effect(() => {
		if (open && sessionId) {
			// Track selectedFormat reactively
			selectedFormat;
			loadPreview();
		}
	});

	async function handleDownload() {
		if (!sessionId) return;
		const url = `/api/conversations/${sessionId}/export?format=${selectedFormat}`;
		if (selectedFormat === 'clipboard') {
			await handleCopy();
			return;
		}
		const a = document.createElement('a');
		a.href = url;
		a.download = '';
		document.body.appendChild(a);
		a.click();
		document.body.removeChild(a);
	}

	async function handleCopy() {
		try {
			let text = preview;
			if (!text) {
				const res = await fetch(`/api/conversations/${sessionId}/export?format=${selectedFormat}`);
				if (selectedFormat === 'clipboard') {
					const data = await res.json();
					text = data.content;
				} else {
					text = await res.text();
				}
			}
			await navigator.clipboard.writeText(text);
			isCopied = true;
			setTimeout(() => { isCopied = false; }, 2000);
		} catch {
			// fallback: select text
		}
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape') onclose();
	}
</script>

{#if open}
	<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
	<div
		class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
		role="dialog"
		aria-modal="true"
		aria-label="Export conversation"
		onkeydown={handleKeydown}
	>
		<!-- Backdrop click -->
		<button class="absolute inset-0 cursor-default" onclick={onclose} aria-label="Close dialog"></button>

		<div class="relative bg-zinc-900 rounded-xl border border-zinc-700 shadow-2xl w-full max-w-3xl max-h-[85vh] flex flex-col mx-4">
			<!-- Header -->
			<div class="flex items-center justify-between px-6 py-4 border-b border-zinc-800">
				<div>
					<h2 class="text-lg font-semibold text-zinc-100">Export Conversation</h2>
					<p class="text-sm text-zinc-500 mt-0.5 truncate max-w-md">{sessionSummary}</p>
				</div>
				<button
					onclick={onclose}
					class="p-1.5 text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800 rounded-lg transition-colors"
					aria-label="Close"
				>
					<svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
						<path d="M6 18L18 6M6 6l12 12" />
					</svg>
				</button>
			</div>

			<!-- Format Selection -->
			<div class="px-6 py-4 border-b border-zinc-800">
				<div class="grid grid-cols-2 gap-2">
					{#each formats as fmt}
						<button
							onclick={() => { selectedFormat = fmt.value; }}
							class="flex items-start gap-3 p-3 rounded-lg border transition-all text-left
								{selectedFormat === fmt.value
									? 'border-indigo-500 bg-indigo-500/10'
									: 'border-zinc-800 hover:border-zinc-700 hover:bg-zinc-800/50'}"
						>
							<svg class="w-5 h-5 mt-0.5 shrink-0 {selectedFormat === fmt.value ? 'text-indigo-400' : 'text-zinc-500'}" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
								<path stroke-linecap="round" stroke-linejoin="round" d={fmt.icon} />
							</svg>
							<div>
								<div class="text-sm font-medium {selectedFormat === fmt.value ? 'text-indigo-300' : 'text-zinc-300'}">
									{fmt.label}
								</div>
								<div class="text-xs text-zinc-500 mt-0.5">{fmt.description}</div>
							</div>
						</button>
					{/each}
				</div>
			</div>

			<!-- Preview -->
			<div class="flex-1 overflow-hidden px-6 py-4 min-h-0">
				<div class="flex items-center justify-between mb-2">
					<span class="text-xs font-medium text-zinc-500 uppercase tracking-wider">Preview</span>
					{#if preview && !isLoading}
						<span class="text-xs text-zinc-500">~{previewTokens.toLocaleString()} tokens</span>
					{/if}
				</div>
				<div class="h-64 overflow-auto rounded-lg bg-zinc-950 border border-zinc-800 p-4">
					{#if isLoading}
						<div class="flex items-center justify-center h-full text-zinc-500 text-sm">
							<svg class="animate-spin w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24">
								<circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
								<path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
							</svg>
							Generating preview...
						</div>
					{:else if preview}
						<pre class="text-xs text-zinc-400 whitespace-pre-wrap break-words font-mono leading-relaxed">{preview.slice(0, 5000)}{preview.length > 5000 ? '\n\n... (truncated)' : ''}</pre>
					{:else}
						<div class="flex items-center justify-center h-full text-zinc-600 text-sm">
							Select a format to preview
						</div>
					{/if}
				</div>
			</div>

			<!-- Actions -->
			<div class="flex items-center justify-between px-6 py-4 border-t border-zinc-800">
				<button
					onclick={onclose}
					class="px-4 py-2 text-sm text-zinc-400 hover:text-zinc-200 transition-colors"
				>
					Cancel
				</button>
				<div class="flex gap-2">
					<button
						onclick={handleCopy}
						disabled={isLoading || !preview}
						class="px-4 py-2 text-sm font-medium rounded-lg border border-zinc-700 text-zinc-300 hover:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
					>
						{isCopied ? 'Copied!' : 'Copy to Clipboard'}
					</button>
					{#if selectedFormat !== 'clipboard'}
						<button
							onclick={handleDownload}
							disabled={isLoading || !preview}
							class="px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
						>
							Download
						</button>
					{/if}
				</div>
			</div>
		</div>
	</div>
{/if}
