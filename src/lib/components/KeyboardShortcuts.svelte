<script lang="ts">
	import { goto } from '$app/navigation';

	function handleKeydown(e: KeyboardEvent) {
		const target = e.target as HTMLElement;
		const isInput = target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable;

		// Cmd+K: Focus search
		if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
			e.preventDefault();
			const searchInput = document.querySelector<HTMLInputElement>('input[placeholder*="Search"]');
			if (searchInput) {
				searchInput.focus();
				searchInput.select();
			} else {
				goto('/search');
			}
			return;
		}

		// Cmd+Shift+D: Toggle dark mode (placeholder)
		if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key === 'D') {
			e.preventDefault();
			document.documentElement.classList.toggle('dark');
			return;
		}

		// Skip other shortcuts when focused on input
		if (isInput) return;

		// Escape: Go back / close modal
		if (e.key === 'Escape') {
			e.preventDefault();
			history.back();
			return;
		}

		// j/k: Navigate in list
		if (e.key === 'j' || e.key === 'k') {
			const rows = document.querySelectorAll<HTMLTableRowElement>('tbody tr');
			if (rows.length === 0) return;

			const focused = document.querySelector<HTMLTableRowElement>('tbody tr.ring-1');
			let index = -1;
			if (focused) {
				index = Array.from(rows).indexOf(focused);
				focused.classList.remove('ring-1', 'ring-indigo-500');
			}

			if (e.key === 'j') {
				index = Math.min(index + 1, rows.length - 1);
			} else {
				index = Math.max(index - 1, 0);
			}

			const nextRow = rows[index];
			if (nextRow) {
				nextRow.classList.add('ring-1', 'ring-indigo-500');
				nextRow.scrollIntoView({ block: 'nearest' });
			}
			return;
		}

		// Enter: Open selected item
		if (e.key === 'Enter') {
			const focused = document.querySelector<HTMLTableRowElement>('tbody tr.ring-1');
			if (focused) {
				focused.click();
			}
			return;
		}

		// ?: Show shortcuts help
		if (e.key === '?') {
			// Could show a modal, for now just alert
			return;
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />
