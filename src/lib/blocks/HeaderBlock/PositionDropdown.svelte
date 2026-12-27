<script lang="ts">
	import Dropdown from '#lib/components/Dropdown.svelte';
	import type { BlockPosition } from '#lib/viewState.svelte.ts';

	/** Where a header adds its blocks; empty until chosen. */
	let { value = $bindable() }: { value: BlockPosition | '' } = $props();
</script>

<Dropdown
	label="Position"
	hint="Where to place the new blocks"
	fullWidth
	options={[
		{ label: 'Immediately below', value: 'top' },
		{ label: 'At the end', value: 'bottom' }
	]}
	bind:value
/>
