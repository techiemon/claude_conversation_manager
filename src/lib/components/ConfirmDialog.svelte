<script lang="ts">
	let { open, title, message, confirmText = 'Confirm', destructive = false, onconfirm, oncancel }: {
		open: boolean;
		title: string;
		message: string;
		confirmText?: string;
		destructive?: boolean;
		onconfirm: () => void;
		oncancel: () => void;
	} = $props();

	function handleKeydown(e: KeyboardEvent) {
		if (!open) return;
		if (e.key === 'Escape') {
			oncancel();
		}
	}

	function handleBackdropClick(e: MouseEvent) {
		if (e.target === e.currentTarget) {
			oncancel();
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

{#if open}
	<!-- Backdrop -->
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
		onclick={handleBackdropClick}
	>
		<!-- Dialog -->
		<div
			class="bg-zinc-900 border border-zinc-700 rounded-xl shadow-2xl max-w-md w-full mx-4 overflow-hidden"
			role="dialog"
			aria-modal="true"
			aria-labelledby="confirm-title"
		>
			<div class="px-6 pt-6 pb-4">
				<h3 id="confirm-title" class="text-lg font-semibold text-zinc-100 mb-2">{title}</h3>
				<p class="text-sm text-zinc-400 leading-relaxed">{message}</p>
			</div>

			<div class="flex items-center justify-end gap-3 px-6 py-4 bg-zinc-900/50 border-t border-zinc-800">
				<button
					type="button"
					onclick={oncancel}
					class="px-4 py-2 text-sm font-medium text-zinc-300 bg-zinc-800 rounded-lg hover:bg-zinc-700 transition-colors"
				>
					Cancel
				</button>
				<button
					type="button"
					onclick={onconfirm}
					class="px-4 py-2 text-sm font-medium rounded-lg transition-colors
						{destructive
							? 'bg-red-600 text-white hover:bg-red-500'
							: 'bg-indigo-600 text-white hover:bg-indigo-500'}"
				>
					{confirmText}
				</button>
			</div>
		</div>
	</div>
{/if}
