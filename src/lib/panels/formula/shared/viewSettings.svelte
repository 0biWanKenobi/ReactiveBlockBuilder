<script lang="ts">
	import { prefersReducedMotion } from 'svelte/motion';
	import { slide } from 'svelte/transition';
	import Dropdown from '#lib/components/Dropdown.svelte';
	import type { FormulaView } from '#lib/formula/engine';
	import { DEFAULT_DOT, graphemes } from '#lib/formula/fieldModel';

	let { view = $bindable(), dot = $bindable() }: { view: FormulaView; dot: string } = $props();

	const id = $props.id();
	const duration = $derived(prefersReducedMotion.current ? 0 : 200);

	const viewOptions = [
		{ label: 'Normal', value: 'normal' },
		{ label: 'Dots', value: 'dots' },
		{ label: 'Value with sign', value: 'sign' }
	] as const satisfies readonly { label: string; value: FormulaView }[];
</script>

<div class="row">
	<span class="label">View</span>
	<Dropdown label="View" fullWidth options={viewOptions} bind:value={view} />
</div>

{#if view === 'dots'}
	<div class="row" transition:slide={{ duration }}>
		<label class="label" for={`${id}-dot`}>Dot</label>
		<input
			type="text"
			id={`${id}-dot`}
			class="dot"
			placeholder={DEFAULT_DOT}
			bind:value={() => dot, (value) => (dot = graphemes(value).at(-1) ?? '')}
		/>
		<p class="field-message hint">
			One character. Preview: {(dot || DEFAULT_DOT).repeat(3)}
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
	.dot {
		box-sizing: border-box;
		min-width: 0;
		width: 64px;
		font-size: var(--ui-font-size-l);
		text-align: center;
	}
	.field-message {
		margin: 0;
		font-size: var(--ui-font-size-s);
		color: var(--ui-text-faint);
	}
	.hint {
		grid-column: 2;
	}
</style>
