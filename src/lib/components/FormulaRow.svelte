<script lang="ts">
	import FieldReadout from '#lib/blocks/ElementBlock/FieldReadout.svelte';
	import { getSheet } from '#lib/editor/editor.svelte';
	import DeleteButton from './DeleteButton.svelte';

	type FormulaRowProps = {
		/** The formula's id. */
		field: string;
		onedit: () => void;
		/** Omit where deleting makes no sense, e.g. for the formula a block shows. */
		ondelete?: () => void;
	};

	let { field, onedit, ondelete }: FormulaRowProps = $props();

	const sheet = getSheet();
</script>

<!-- One formula as the sidebars list it: its id and value, then its actions. -->
<div class="formula-row">
	<span class="readout"><FieldReadout {sheet} {field} /></span>
	<button
		type="button"
		class="edit"
		aria-label={`Edit formula ${field}`}
		title="Edit formula"
		onclick={onedit}
	>
		<svg inline-src="pencil" />
	</button>
	{#if ondelete}
		<DeleteButton label={`Delete formula ${field}`} onconfirm={ondelete} />
	{/if}
</div>

<style>
	/* The hover colour is the idle border, so hovering fills the outline in. */
	.formula-row {
		display: flex;
		align-items: center;
		gap: 4px;
		padding: 7px 3px 7px 11px;
		border: 1px solid var(--ui-bg-hover);
		border-radius: var(--ui-radius-m);
		transition: background-color 120ms ease;
	}
	.formula-row:hover {
		background: var(--ui-bg-hover);
	}
	.readout {
		display: flex;
		min-width: 0;
		margin-right: auto;
	}
	/* Matches DeleteButton: hover only thickens the icon. */
	.edit {
		display: grid;
		place-items: center;
		flex: none;
		width: 32px;
		height: 32px;
		padding: 0;
		border: 0;
		border-radius: 6px;
		background: transparent;
		color: var(--ui-text-faint);
	}
	.edit:hover {
		color: var(--ui-text);
	}
	svg {
		transition: stroke-width 120ms ease;
	}
	.edit:hover svg {
		stroke-width: 2.8;
	}
	@media (prefers-reduced-motion: reduce) {
		.formula-row,
		svg {
			transition: none;
		}
	}
</style>
