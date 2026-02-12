<script lang="ts">
	import '../app.css';
	import Sidebar from '$lib/components/layout/Sidebar.svelte';
	import TopBar from '$lib/components/layout/TopBar.svelte';
	import KeyboardShortcuts from '$lib/components/KeyboardShortcuts.svelte';

	let { children, data } = $props();
</script>

<KeyboardShortcuts />

<div class="grid grid-cols-[250px_1fr] min-h-screen bg-zinc-950 text-zinc-100">
	<!-- Sidebar -->
	<aside class="border-r border-zinc-800 bg-zinc-900 overflow-y-auto h-screen sticky top-0">
		<Sidebar projects={data.projects} tags={data.tags} />
	</aside>

	<!-- Main content area -->
	<main class="flex flex-col min-h-screen overflow-y-auto">
		<TopBar stats={data.stats} />
		<div class="flex-1">
			{@render children()}
		</div>
	</main>
</div>
