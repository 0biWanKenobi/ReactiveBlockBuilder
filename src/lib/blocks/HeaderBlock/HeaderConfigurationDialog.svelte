<script lang="ts">
	import Dialog from '#lib/components/Dialog.svelte';
	import type { BlockPosition, HeaderSelectorRequest } from '#lib/viewState.svelte.ts';
	import BlockTypeDropdown from './BlockTypeDropdown.svelte';
	import PositionDropdown from './PositionDropdown.svelte';

	let { onconfirm, oncancel }: HeaderSelectorRequest = $props();

	let title = $state<string>('');
	let selectedBlockType = $state<string>('');
	let itemClass = $state('');
	let blockPlacement = $state<BlockPosition | ''>('');

	const saveDisabled = $derived(!selectedBlockType || !blockPlacement);
</script>

<Dialog variant="sheet" bind:open={() => true, (open) => !open && oncancel()}>
	{#snippet header()}
		<h2>Header Configuration</h2>
	{/snippet}

	<label class="row">
		<span class="label"> Title </span>
		<input type="text" placeholder="e.g. Spell List" bind:value={title} />
	</label>

	<div class="row">
		<span class="label">On Add</span>
		<BlockTypeDropdown bind:value={selectedBlockType} />
	</div>

	<div class="row">
		<span class="label">Position</span>
		<PositionDropdown bind:value={blockPlacement} />
	</div>

	<label class="row">
		<span class="label">Item class</span>
		<input type="text" placeholder="Optional, e.g. spell-row" bind:value={itemClass} />
	</label>

	{#snippet actions()}
		<button type="button" class="rbb-dialog-button" onclick={oncancel}>Cancel</button>
		<button
			type="button"
			class="rbb-dialog-button primary"
			inert={saveDisabled}
			disabled={saveDisabled}
			onclick={() =>
				onconfirm(title, selectedBlockType, blockPlacement as BlockPosition, itemClass)}
		>
			Confirm
		</button>
	{/snippet}
</Dialog>

<style>
	.row input {
		font-weight: 400;
		font-size: 0.8rem;
	}

	.row {
		display: grid;
		grid-template-columns: 64px minmax(0, 1fr);
		align-items: center;
		gap: 6px 10px;
		padding-block: 6px;
	}
	.label {
		font-size: var(--ui-font-size-s);
		font-weight: 700;
		color: var(--ui-text-muted);
	}
</style>
