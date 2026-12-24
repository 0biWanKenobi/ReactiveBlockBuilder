<script lang="ts">
	import Pill from '#lib/components/Pill.svelte';
	import type { DetailsTab } from './detailsRequest.svelte.ts';

	let { tab = $bindable() }: { tab: DetailsTab } = $props();
</script>

<div class="tabs">
	<Pill label="Properties" selected={tab == 'properties'} onchange={() => (tab = 'properties')} />
	<Pill label="Notes" selected={tab == 'notes'} onchange={() => (tab = 'notes')} />
</div>

<style>
	.tabs {
		display: flex;
		gap: 8px;
	}
</style>
