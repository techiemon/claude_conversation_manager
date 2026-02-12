<script lang="ts">
	import type { Backup } from '$lib/types/index.js';
	import { formatDate } from '$lib/utils/time.js';
	import { invalidateAll } from '$app/navigation';

	let { data }: { data: { backups: Backup[] } } = $props();

	let isCreating = $state(false);
	let backupName = $state('');
	let confirmDelete = $state<string | null>(null);
	let restoring = $state<string | null>(null);
	let restoreResult = $state<{ restored: number; errors: number } | null>(null);

	function formatSize(bytes: number): string {
		if (bytes >= 1_000_000_000) return `${(bytes / 1_000_000_000).toFixed(1)} GB`;
		if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(1)} MB`;
		if (bytes >= 1_000) return `${(bytes / 1_000).toFixed(1)} KB`;
		return `${bytes} B`;
	}

	async function createBackup() {
		isCreating = true;
		try {
			await fetch('/api/backups', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ name: backupName || undefined })
			});
			backupName = '';
			await invalidateAll();
		} catch (err) {
			console.error('Backup creation failed:', err);
		} finally {
			isCreating = false;
		}
	}

	async function deleteBackup(id: string) {
		try {
			await fetch(`/api/backups/${id}`, { method: 'DELETE' });
			confirmDelete = null;
			await invalidateAll();
		} catch (err) {
			console.error('Backup deletion failed:', err);
		}
	}

	async function restoreFromBackup(id: string) {
		restoring = id;
		restoreResult = null;
		try {
			const res = await fetch(`/api/backups/${id}/restore`, { method: 'POST' });
			restoreResult = await res.json();
		} catch (err) {
			console.error('Restore failed:', err);
		} finally {
			restoring = null;
		}
	}
</script>

<svelte:head>
	<title>Backups - CCM</title>
</svelte:head>

<div class="max-w-3xl mx-auto p-8">
	<div class="flex items-center justify-between mb-8">
		<h1 class="text-2xl font-bold">Backups</h1>
		<div class="flex items-center gap-3">
			<input
				type="text"
				bind:value={backupName}
				placeholder="Backup name (optional)"
				class="px-3 py-2 bg-zinc-800 border border-zinc-700 rounded-lg text-sm"
			/>
			<button
				onclick={createBackup}
				disabled={isCreating}
				class="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 rounded-lg text-sm font-medium"
			>
				{isCreating ? 'Creating...' : 'Create Backup'}
			</button>
		</div>
	</div>

	{#if restoreResult}
		<div class="mb-6 p-4 bg-green-900/20 border border-green-800/50 rounded-lg text-sm">
			Restored {restoreResult.restored} sessions.
			{#if restoreResult.errors > 0}
				<span class="text-yellow-400">{restoreResult.errors} errors.</span>
			{/if}
		</div>
	{/if}

	{#if data.backups.length === 0}
		<div class="text-center py-12 text-zinc-500">
			<p class="text-lg mb-1">No backups yet</p>
			<p class="text-sm">Create a backup to save your current conversation files.</p>
		</div>
	{:else}
		<div class="space-y-3">
			{#each data.backups as backup}
				<div class="bg-zinc-900 border border-zinc-800 rounded-lg p-4">
					<div class="flex items-center justify-between mb-2">
						<div>
							<h3 class="font-medium text-zinc-200">{backup.name}</h3>
							<div class="flex items-center gap-4 text-xs text-zinc-500 mt-1">
								<span>{formatDate(backup.created_at)}</span>
								<span>{backup.session_count} sessions</span>
								<span>{formatSize(backup.total_size)}</span>
							</div>
						</div>
						<div class="flex items-center gap-2">
							<button
								onclick={() => restoreFromBackup(backup.id)}
								disabled={restoring === backup.id}
								class="px-3 py-1.5 text-xs font-medium bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-colors disabled:opacity-50"
							>
								{restoring === backup.id ? 'Restoring...' : 'Restore'}
							</button>
							{#if confirmDelete === backup.id}
								<button
									onclick={() => deleteBackup(backup.id)}
									class="px-3 py-1.5 text-xs font-medium bg-red-600 hover:bg-red-500 rounded-lg transition-colors"
								>
									Confirm Delete
								</button>
								<button
									onclick={() => (confirmDelete = null)}
									class="px-3 py-1.5 text-xs text-zinc-400 hover:text-zinc-200"
								>
									Cancel
								</button>
							{:else}
								<button
									onclick={() => (confirmDelete = backup.id)}
									class="px-3 py-1.5 text-xs font-medium text-red-400 hover:text-red-300 transition-colors"
								>
									Delete
								</button>
							{/if}
						</div>
					</div>
				</div>
			{/each}
		</div>
	{/if}
</div>
