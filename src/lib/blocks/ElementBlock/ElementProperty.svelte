<script lang="ts">
	import { tick, type Snippet } from 'svelte';
	import { cubicIn } from 'svelte/easing';
	import { prefersReducedMotion } from 'svelte/motion';
	import { fly, slide, type TransitionConfig } from 'svelte/transition';
	import type { Sheet } from '#lib/formula/engine';
	import { canRoll, describeRoll, rollField } from '#lib/formula/fields';
	import type { Property } from './ElementBlock.svelte';
	import { resolveFormula } from '#lib/formula/resolver';

	type ElementPropertyProps = {
		property: Property;
		sheet: Sheet;
		/** Controls placed at the chip's end, e.g. the edit and remove menu. They get
		 * `closeRolls`, so a menu opening there can make room by closing the results. */
		actions?: Snippet<[{ closeRolls: () => void }]>;
	};

	let { property, sheet, actions }: ElementPropertyProps = $props();

	type Roll = { id: number; total: number; detail: string };
	/** Only the latest rolls stay; older ones are dropped first. */
	const MAX_ROLLS = 5;

	let rolls = $state<Roll[]>([]);
	let rollError = $state('');
	let nextRollId = 0;
	let root: HTMLElement;

	const resolved = $derived.by(() => {
		return resolveFormula({ sheet, field: property.field });
	});
	const hasDice = $derived(resolved.value?.rollable);
	/** Its own dice, or a bonus added to another formula's roll. */
	const rollable = $derived(!resolved.error && canRoll(sheet, property.field, hasDice));
	const rolled = $derived(rolls.length > 0);
	const motion = $derived(prefersReducedMotion.current ? 0 : 1);

	/** Longer formulas are cut with an ellipsis until tapped. */
	const LONG_FORMULA = 18;
	let expanded = $state(false);
	const expression = $derived(resolved.value?.expression ?? '');
	const long = $derived(expression.length > LONG_FORMULA);
	/** Break opportunities after operators and underscores; <wbr> marks them. */
	const segments = $derived(expression.split(/(?<=[_+\-*/(,])/));

	async function roll() {
		expanded = false; // rolling hides the formula anyway
		try {
			const outcome = rollField(sheet, property.field);
			rolls = [...rolls, { id: nextRollId++, total: outcome.total, detail: describeRoll(outcome) }];
			if (rolls.length > MAX_ROLLS) rolls = rolls.slice(-MAX_ROLLS);
			rollError = '';
		} catch (error) {
			rollError = error instanceof Error ? error.message : String(error);
		}
		await tick();
		showLatest();
	}

	/** The card grows in the scrolling list; keep the newest result in view. Called again
	 * once a new row has slid open, since the first scroll only saw part of its height. */
	function showLatest() {
		root.scrollIntoView({ block: 'nearest', behavior: motion ? 'smooth' : 'auto' });
	}

	function closeRolls() {
		rolls = [];
	}

	/** The dropped roll flashes the error colour, then collapses and fades. */
	function drop(node: HTMLElement): TransitionConfig {
		const height = node.offsetHeight;
		return {
			duration: 260 * motion,
			easing: cubicIn,
			css: (t, u) =>
				`height: ${t * height}px; opacity: ${t}; transform: scale(${0.9 + 0.1 * t});` +
				`background-color: color-mix(in srgb, var(--sheet-error, var(--ui-danger)) ${Math.min(1, u * 3) * 100}%, transparent);`
		};
	}
</script>

<div class={['rbb-element-property', { rolled, expanded }]} bind:this={root}>
	<span class="rbb-element-property-label" title={property.label}>{property.label}</span>
	{#if resolved.error}
		<span class="rbb-element-property-error" title={resolved.error}>⚠ {resolved.error}</span>
		{@render actions?.({ closeRolls })}
	{:else if rollable}
		{#if long && expanded}
			<!-- Expanded: the formula drops onto its own full-width line and wraps. -->
			<span class="rbb-element-property-formula full" in:fly={{ y: -6, duration: 200 * motion }}>
				{#each segments as segment, i (i)}{segment}<wbr />{/each}
			</span>
			<button
				class="rbb-element-formula-collapse"
				type="button"
				aria-label={`Collapse ${property.label} formula`}
				title="Collapse formula"
				onclick={() => (expanded = false)}
			>
				<svg inline-src="close" />
			</button>
		{:else if long}
			<button
				class="rbb-element-property-formula long"
				type="button"
				aria-expanded="false"
				aria-label={`Show full formula: ${expression}`}
				onclick={() => (expanded = true)}
				in:fly={{ x: 8, duration: 200 * motion }}
			>
				{expression}
			</button>
		{:else}
			<span class="rbb-element-property-formula">{expression}</span>
		{/if}
		<button
			class="rbb-element-roll"
			type="button"
			aria-label={`${rolled ? 'Roll again' : 'Roll'} ${property.label}`}
			title={rolled ? 'Roll again' : 'Roll'}
			onclick={roll}
		>
			<svg inline-src="dice" />
		</button>
		<!-- Before the results: they hang beside the chip, the actions stay inside it. -->
		{@render actions?.({ closeRolls })}
		{#if rolled}
			<div
				class="rbb-element-rolls"
				aria-live="polite"
				aria-label={`Last rolls of ${property.label}`}
				in:fly={{ x: -8, duration: 220 * motion }}
				out:fly={{ x: -8, duration: 160 * motion }}
			>
				{#each rolls as entry (entry.id)}
					<div
						class="rbb-element-roll-row"
						in:slide={{ duration: 260 * motion }}
						out:drop
						onintroend={showLatest}
					>
						<span class="rbb-element-roll-total">{entry.total}</span>
						<span class="rbb-element-roll-detail">{entry.detail}</span>
					</div>
				{/each}
				<button
					class="rbb-element-rolls-clear"
					type="button"
					aria-label={`Clear ${property.label} rolls`}
					title="Clear rolls"
					onclick={closeRolls}
				>
					<svg inline-src="close" />
				</button>
			</div>
		{/if}
		{#if rollError}
			<span class="rbb-element-property-error" title={rollError}>⚠ {rollError}</span>
		{/if}
	{:else}
		<span class="rbb-element-property-value">{String(resolved.value?.value ?? '—')}</span>
		{@render actions?.({ closeRolls })}
	{/if}
</div>

<style>
	/* Structure only; appearance lives in the theme's Element stylesheet. */
	.rbb-element-property {
		position: relative;
		display: inline-flex;
		align-items: center;
		gap: 10px;
		max-width: 100%;
		min-height: 40px;
		padding: 4px 4px 4px 12px;
		box-sizing: border-box;
	}
	.rbb-element-property:not(:has(> button)) {
		padding-right: 12px;
	}
	.rbb-element-property > * {
		position: relative;
	}
	.rbb-element-property-label,
	.rbb-element-property-formula {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.rbb-element-property-label {
		flex: 0 1 auto; /* shrinks with an ellipsis when the row is tight */
		max-width: 240px;
		line-height: 32px;
		transition: max-width 240ms ease;
	}
	.rbb-element-property-formula {
		max-width: 220px;
		transition:
			max-width 240ms ease,
			opacity 160ms ease,
			margin 240ms ease;
	}
	.long {
		max-width: 120px;
		padding: 4px 0;
		border: 0;
		background: transparent;
		font: inherit;
		text-align: left;
	}
	/* Expanded: wrap the chip so the formula gets the full width on a second line.
	   Breaks prefer the <wbr> hints; overflow-wrap: anywhere is the last resort. */
	.expanded {
		flex-wrap: wrap;
		row-gap: 2px;
		padding-bottom: 8px;
	}
	/* Lines wrap before items shrink, so cap the name to leave room for
	   the roll and collapse buttons (32 + 28 + two 10px gaps). */
	.expanded .rbb-element-property-label {
		max-width: min(240px, calc(100% - 84px));
	}
	.full {
		order: 10;
		flex-basis: 100%;
		max-width: none;
		padding-right: 8px;
		white-space: normal;
		overflow-wrap: anywhere;
		text-overflow: clip;
	}
	.rbb-element-formula-collapse {
		order: 5;
		margin-left: auto;
		display: grid;
		place-items: center;
		width: 28px;
		height: 28px;
		padding: 0;
	}

	.rbb-element-roll {
		flex: none;
		display: grid;
		place-items: center;
		width: 32px;
		height: 32px;
		padding: 0;
	}

	/* The actions belong to the dice: sit closer than the chip's gap. */
	.rbb-element-roll + :global(button) {
		margin-left: -6px;
	}

	/* Rolled: only the top 40px strip keeps the chip fill (::before, coloured by the theme);
	   the results card hangs below it in normal flow, so the list grows instead of clipping. */
	.rolled {
		align-items: flex-start;
		padding-right: 0;
	}
	.rolled::before {
		content: '';
		position: absolute;
		inset: 0 0 auto;
		height: 40px;
	}
	.rolled .rbb-element-property-label {
		max-width: 120px;
	}
	.rolled .rbb-element-property-formula {
		max-width: 0;
		opacity: 0;
		margin-left: -10px;
	}
	.rbb-element-rolls {
		display: inline-flex;
		flex-direction: column;
		min-width: 168px;
		margin-top: -4px;
		overflow: hidden;
	}
	.rbb-element-roll-row {
		display: flex;
		align-items: center;
		gap: 12px;
		height: 40px;
		padding: 0 40px 0 12px;
		box-sizing: border-box;
		overflow: hidden;
	}
	.rbb-element-roll-total {
		min-width: 24px;
	}
	.rbb-element-roll-detail {
		white-space: nowrap;
	}
	.rbb-element-rolls-clear {
		position: absolute;
		top: 8px;
		right: 6px;
		display: grid;
		place-items: center;
		width: 24px;
		height: 24px;
		padding: 0;
	}
	@media (prefers-reduced-motion: reduce) {
		.rbb-element-property-label,
		.rbb-element-property-formula {
			transition: none;
		}
	}
</style>
