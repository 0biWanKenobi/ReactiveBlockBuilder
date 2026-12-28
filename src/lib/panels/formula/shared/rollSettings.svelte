<script lang="ts">
	import { prefersReducedMotion } from 'svelte/motion';
	import { slide } from 'svelte/transition';
	import Dropdown from '#lib/components/Dropdown.svelte';
	import type { FormulaClick, Sheet } from '#lib/formula/engine';
	import type { RollDraft } from './rollDraft.svelte';

	let { draft, sheet }: { draft: RollDraft; sheet: Sheet } = $props();

	const duration = $derived(prefersReducedMotion.current ? 0 : 200);

	const clickOptions = [
		{ label: 'Roll', value: 'roll' },
		{ label: 'Nothing', value: 'nothing' }
	] as const satisfies readonly { label: string; value: FormulaClick }[];
	const rollOptions = $derived(
		draft.rollable
			? ([
					{ label: 'As Is', value: 'as is' },
					{ label: 'Bonus to base die', value: 'bonus' }
				] as const)
			: ([{ label: 'Bonus to base die', value: 'bonus' }] as const)
	);
	const baseDieOptions = $derived([
		{ label: 'Choose a rollable formula…', value: '' },
		...draft.candidates.map((candidate) => ({ label: candidate, value: candidate }))
	]);
</script>

<div class="row">
	<span class="label">On click</span>
	<Dropdown
		label="On click"
		fullWidth
		options={clickOptions}
		bind:value={() => draft.onClick, (value) => (draft.clickChoice = value)}
	/>
	<p class="field-message hint">
		{draft.onClick === 'roll' ? 'Tapping the block rolls it.' : 'Tapping the block does nothing.'}
	</p>
</div>

{#if draft.onClick === 'roll'}
	<div class="row" transition:slide={{ duration }}>
		<span class="label">Roll</span>
		<Dropdown
			label="Roll"
			fullWidth
			options={rollOptions}
			bind:value={() => draft.shownRoll, (value) => (draft.roll = value)}
		/>
	</div>
{/if}

{#if draft.bonus}
	<div class="row" transition:slide={{ duration }}>
		<span class="label">Base die</span>
		<Dropdown
			label="Base die"
			fullWidth
			options={baseDieOptions}
			disabled={draft.candidates.length === 0}
			bind:value={draft.baseDie}
		/>
		<p class={['field-message', 'hint', { error: draft.candidates.length === 0 }]}>
			{#if draft.candidates.length === 0}
				No rollable formula can be a base die here yet.
			{:else if !draft.baseDieValid}
				Pick the formula whose roll this value is added to.
			{:else}
				Rolls {draft.baseDie} ({sheet[draft.baseDie]?.formula}) + this value.
			{/if}
		</p>
	</div>
{/if}

<style>
	.row {
		display: grid;
		grid-template-columns: 64px minmax(0, 1fr);
		align-items: center;
		gap: 6px 10px;
	}
	.label {
		font-size: var(--ui-font-size-s);
		font-weight: 700;
		color: var(--ui-text-muted);
	}
	.field-message {
		margin: 0;
		font-size: var(--ui-font-size-s);
		color: var(--ui-text-faint);
	}
	.field-message.error {
		color: var(--ui-danger);
	}
	.hint {
		grid-column: 2;
	}
</style>
