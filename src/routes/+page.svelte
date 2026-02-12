<script lang="ts">
	import ConversationList from '$lib/components/conversations/ConversationList.svelte';

	let { data } = $props();
</script>

<svelte:head>
	<title>CCM - Conversations</title>
</svelte:head>

<div class="p-6">
	<ConversationList
		sessions={data.sessions}
		total={data.total}
		currentPage={data.page}
		limit={data.limit}
	/>
</div>
