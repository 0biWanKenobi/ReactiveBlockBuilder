<script lang="ts">
	import type { Property } from './ElementBlock.svelte';

	type ElementDialogProps = {
		properties: Property[];
	};

	let { properties } = $props();
</script>

<ul>
	{#each properties as property, id (id)}
		<li>{property.label}</li>
	{/each}
</ul>
