<script lang="ts">
	import type { Sheet } from '#lib';
	import SearchField from '#lib/blocks/ElementBlock/SearchField.svelte';
	import AddToggle from '#lib/components/AddToggle.svelte';
	import FormulaRow from '#lib/components/FormulaRow.svelte';
	import { removeField } from '#lib/formula/fields';
	import FormulaDialog from '../formula/formulaDialog.svelte';

	let { sheet }: { sheet: Sheet } = $props();

	const id = $props.id();
	let query = $state('');
	/** The formula being edited; null while adding one. Only read while the dialog is open. */
	let editing = $state<string | null>(null);
	let dialogOpen = $state(false);

	/** Prefix match, as in the element dialog's searches. */
	const visible = $derived(
		Object.keys(sheet).filter((key) => key.toLowerCase().startsWith(query.trim().toLowerCase()))
	);

	function openDialog(formulaId: string | null) {
		editing = formulaId;
		dialogOpen = true;
	}
</script>

<div class="toolbar">
	<div class="search"><SearchField label="Search formula.." bind:value={query} /></div>
	<AddToggle
		open={dialogOpen && editing === null}
		noun="formula"
		controls={`${id}-dialog`}
		ontoggle={() => openDialog(null)}
	/>
</div>

<ul class="formula-scroll">
	{#each visible as key (key)}
		<li>
			<FormulaRow
				field={key}
				onedit={() => openDialog(key)}
				ondelete={() => removeField(sheet, key)}
			/>
		</li>
	{:else}
		<li class="empty">
			{Object.keys(sheet).length === 0
				? 'No formulas yet.'
				: `No formula starts with “${query.trim()}”.`}
		</li>
	{/each}
</ul>

{#if dialogOpen}
	<div id={`${id}-dialog`}>
		<FormulaDialog bind:open={dialogOpen} formulaId={editing} />
	</div>
{/if}

<style>
	.toolbar {
		display: flex;
		gap: 8px;
		margin-bottom: 12px;
	}
	.search {
		flex: 1;
		min-width: 0;
	}
	/* Room above the first row for its focus ring; the scrollbar stays at the pane edge. */
	.formula-scroll {
		flex: 1;
		min-height: 0;
		display: flex;
		flex-direction: column;
		gap: 6px;
		margin: 0 -16px;
		padding: 4px 16px 16px;
		overflow-y: auto;
		list-style: none;
	}
	.empty {
		padding: 8px 12px;
		font-size: var(--ui-font-size-m);
		font-style: italic;
		color: var(--ui-text-faint);
	}
</style>
