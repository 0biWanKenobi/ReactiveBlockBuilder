<script lang="ts">
	import ConfirmationDialog from '#lib/components/ConfirmationDialog.svelte';
	import { resolveFormula } from '#lib/formula/resolver.ts';
	import { canRoll, formatValue, rollField } from '#lib/formula/fields.ts';
	import { type Sheet, type RollOutcome } from '../formula/engine';
	type Attrs = { field: string; label: string; showLabel: boolean };

	let { attrs, sheet }: { attrs: Attrs; sheet: Sheet } = $props();
	let evaluated = $derived.by(() => {
		return resolveFormula({ sheet, field: attrs.field });
	});
	/** Its own dice, or a bonus added to another formula's roll. */
	const rollable = $derived(!evaluated.error && canRoll(sheet, attrs.field));
	const shownValue = $derived.by(() => {
		const value = evaluated.value;
		if (value?.rollable) return value.expression;
		return value ? formatValue(sheet[attrs.field], value.value) : '—';
	});
	let lastRoll = $state<RollOutcome | null>(null);
	let rollError = $state('');

	let rollDialogOpen = $state(false);
	function roll() {
		if (!evaluated.value) return;
		try {
			lastRoll = rollField(sheet, attrs.field);
			rollError = '';
		} catch (error) {
			rollError = error instanceof Error ? error.message : String(error);
		}
	}
</script>

{#snippet rollResult(outcome: RollOutcome)}
	<strong class="rbb-roll-total">{outcome.total}</strong>
	<small class="rbb-roll-detail">
		{#each outcome.dice as pool, p (p)}
			{#if p > 0}
				·
			{/if}
			[{#each pool.rolls as value, i (i)}
				{#if i > 0},{/if}
				{#if pool.kept[i]}
					{value}
				{:else}
					<s>{value}</s>
				{/if}
			{/each}]
		{/each}
	</small>
	{#if rollError}
		<span class="rbb-formula-error" title={rollError}>⚠ {rollError}</span>
	{/if}
{/snippet}

<span class="rbb-formula" title={attrs.field}>
	{#if attrs.showLabel && attrs.label}<span class="rbb-formula-label">{attrs.label}:</span>{/if}
	{#if evaluated.error}
		<span class="rbb-formula-error" title={evaluated.error}>⚠ {evaluated.error}</span>
	{:else if rollable}
		<button class="rbb-roll" type="button" onclick={() => (rollDialogOpen = true)}>🎲</button>
	{/if}

	<span class="rbb-formula-value">{shownValue}</span>
</span>

{#if rollable}
	<ConfirmationDialog
		bind:open={rollDialogOpen}
		variant="sheet"
		title={'Click to Roll ' + (attrs.showLabel ? attrs.label : attrs.field)}
		buttons={[{ text: '🎲', action: roll, keepOpen: true }, { text: 'Cancel' }]}
	>
		{#if lastRoll}
			{@render rollResult(lastRoll)}
		{/if}
	</ConfirmationDialog>
{/if}
