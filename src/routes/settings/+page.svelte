<script lang="ts">
	import type { PageData } from './$types.js';

	let { data }: { data: PageData } = $props();
	let settings = $state({ ...data.settings });
	let saving = $state(false);
	let saved = $state(false);
	let newDir = $state('');

	async function save() {
		saving = true;
		saved = false;
		try {
			const res = await fetch('/api/settings', {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(settings)
			});
			if (res.ok) {
				saved = true;
				setTimeout(() => (saved = false), 2000);
			}
		} finally {
			saving = false;
		}
	}

	function addDir() {
		const dir = newDir.trim();
		if (dir && !settings.source_dirs.includes(dir)) {
			settings.source_dirs = [...settings.source_dirs, dir];
			newDir = '';
		}
	}

	function removeDir(index: number) {
		settings.source_dirs = settings.source_dirs.filter((_: string, i: number) => i !== index);
	}
</script>

<div class="max-w-2xl mx-auto p-8">
	<h1 class="text-2xl font-bold mb-8">Settings</h1>

	<div class="space-y-8">
		<!-- Source Directories -->
		<section>
			<h2 class="text-lg font-semibold mb-3 text-zinc-200">Source Directories</h2>
			<p class="text-sm text-zinc-400 mb-3">
				Directories to scan for Claude Code conversation history.
			</p>
			<div class="space-y-2">
				{#each settings.source_dirs as dir, i}
					<div class="flex items-center gap-2 bg-zinc-800 rounded-lg px-3 py-2">
						<span class="flex-1 font-mono text-sm">{dir}</span>
						<button
							onclick={() => removeDir(i)}
							class="text-zinc-500 hover:text-red-400 text-sm"
						>
							Remove
						</button>
					</div>
				{/each}
				<div class="flex gap-2">
					<input
						type="text"
						bind:value={newDir}
						placeholder="Add directory path..."
						class="flex-1 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm"
						onkeydown={(e: KeyboardEvent) => e.key === 'Enter' && addDir()}
					/>
					<button
						onclick={addDir}
						class="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-medium"
					>
						Add
					</button>
				</div>
			</div>
		</section>

		<!-- API Key -->
		<section>
			<h2 class="text-lg font-semibold mb-3 text-zinc-200">Anthropic API Key</h2>
			<p class="text-sm text-zinc-400 mb-3">Required for AI-powered compression.</p>
			<input
				type="password"
				bind:value={settings.anthropic_api_key}
				placeholder="sk-ant-..."
				class="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm font-mono"
			/>
		</section>

		<!-- Auto Index -->
		<section>
			<h2 class="text-lg font-semibold mb-3 text-zinc-200">Auto-Index Interval</h2>
			<p class="text-sm text-zinc-400 mb-3">How often to check for new conversations (seconds).</p>
			<input
				type="number"
				bind:value={settings.auto_index_interval}
				min="60"
				max="3600"
				class="w-32 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm"
			/>
		</section>

		<!-- Dark Mode -->
		<section>
			<label class="flex items-center gap-3">
				<input
					type="checkbox"
					bind:checked={settings.dark_mode}
					class="w-5 h-5 rounded bg-zinc-800 border-zinc-600"
				/>
				<span class="text-lg font-semibold text-zinc-200">Dark Mode</span>
			</label>
		</section>

		<!-- Save Button -->
		<div class="flex items-center gap-4 pt-4 border-t border-zinc-800">
			<button
				onclick={save}
				disabled={saving}
				class="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 rounded-lg font-medium"
			>
				{saving ? 'Saving...' : 'Save Settings'}
			</button>
			{#if saved}
				<span class="text-green-400 text-sm">Settings saved!</span>
			{/if}
		</div>
	</div>
</div>
