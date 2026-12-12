<script lang="ts">
	import { tick } from 'svelte';
	import { cubicIn } from 'svelte/easing';
	import { prefersReducedMotion } from 'svelte/motion';
	import { fly, slide, type TransitionConfig } from 'svelte/transition';
	import { executeRoll, resolve, type RollOutcome, type Sheet } from '#lib/formula/engine.ts';
	import type { Property } from './ElementBlock.svelte';

	type ElementPropertyProps = {
		property: Property;
		sheet: Sheet;
	};

	let { property, sheet }: ElementPropertyProps = $props();

	type Roll = { id: number; total: number; detail: string };
	/** Only the latest rolls stay; older ones are dropped first. */
	const MAX_ROLLS = 5;

	let rolls = $state<Roll[]>([]);
	let rollError = $state('');
	let nextRollId = 0;
	let root: HTMLElement;

	const resolved = $derived.by(() => {
		try {
			return { value: resolve(sheet, property.field), error: '' };
		} catch (error) {
			return { value: null, error: error instanceof Error ? error.message : String(error) };
		}
	});
	const rollable = $derived(!!resolved.value?.rollable);
	const rolled = $derived(rolls.length > 0);
	const motion = $derived(prefersReducedMotion.current ? 0 : 1);

	/** Longer formulas are cut with an ellipsis until tapped. */
	const LONG_FORMULA = 18;
	let expanded = $state(false);
	const expression = $derived(resolved.value?.expression ?? '');
	const long = $derived(expression.length > LONG_FORMULA);
	/** Break opportunities after operators and underscores; <wbr> marks them. */
	const segments = $derived(expression.split(/(?<=[_+\-*/(,])/));

	/** Kept dice first, then the flat modifier, e.g. "12 + 5". */
	function describeRoll(outcome: RollOutcome): string {
		const kept = outcome.dice.flatMap((pool) => pool.rolls.filter((_, i) => pool.kept[i]));
		const modifier = outcome.total - kept.reduce((sum, value) => sum + value, 0);
		const parts = kept.map(String);
		if (modifier > 0 || parts.length === 0) parts.push(String(modifier));
		const detail = parts.join(' + ');
		return modifier < 0 ? `${detail} − ${-modifier}` : detail;
	}

	async function roll() {
		expanded = false; // rolling hides the formula anyway
		try {
			const outcome = executeRoll(sheet, property.field);
			rolls = [...rolls, { id: nextRollId++, total: outcome.total, detail: describeRoll(outcome) }];
			if (rolls.length > MAX_ROLLS) rolls = rolls.slice(-MAX_ROLLS);
			rollError = '';
		} catch (error) {
			rollError = error instanceof Error ? error.message : String(error);
		}
		// The card grows in the scrolling list; keep the newest result in view.
		await tick();
		root.scrollIntoView({ block: 'nearest', behavior: motion ? 'smooth' : 'auto' });
	}

	/** The dropped roll flashes the error colour, then collapses and fades. */
	function drop(node: HTMLElement): TransitionConfig {
		const height = node.offsetHeight;
		return {
			duration: 260 * motion,
			easing: cubicIn,
			css: (t, u) =>
				`height: ${t * height}px; opacity: ${t}; transform: scale(${0.9 + 0.1 * t});` +
				`background-color: color-mix(in srgb, var(--sheet-error) ${Math.min(1, u * 3) * 100}%, transparent);`
		};
	}
</script>

<div class={['rbb-element-property', { rolled, expanded }]} bind:this={root}>
	<span class="rbb-element-property-label" title={property.label}>{property.label}</span>
	{#if resolved.error}
		<span class="rbb-element-property-error" title={resolved.error}>⚠ {resolved.error}</span>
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
				<svg
					aria-hidden="true"
					width="14"
					height="14"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2.2"
					stroke-linecap="round"
				>
					<path d="M6 6l12 12M18 6L6 18" />
				</svg>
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
			<svg
				aria-hidden="true"
				width="18"
				height="18"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="1.8"
				stroke-linejoin="round"
			>
				<path d="M12 2.5l8.5 4.9v9.2L12 21.5l-8.5-4.9V7.4z" />
				<path d="M12 2.5L7.5 15h9z" />
				<path d="M3.5 7.4l4 7.6M20.5 7.4l-4 7.6M7.5 15L12 21.5l4.5-6.5" />
			</svg>
		</button>
		{#if rolled}
			<div
				class="rbb-element-rolls"
				aria-live="polite"
				aria-label={`Last rolls of ${property.label}`}
				in:fly={{ x: -8, duration: 220 * motion }}
				out:fly={{ x: -8, duration: 160 * motion }}
			>
				{#each rolls as entry (entry.id)}
					<div class="rbb-element-roll-row" in:slide={{ duration: 260 * motion }} out:drop>
						<span class="rbb-element-roll-total">{entry.total}</span>
						<span class="rbb-element-roll-detail">{entry.detail}</span>
					</div>
				{/each}
				<button
					class="rbb-element-rolls-clear"
					type="button"
					aria-label={`Clear ${property.label} rolls`}
					title="Clear rolls"
					onclick={() => (rolls = [])}
				>
					<svg
						aria-hidden="true"
						width="14"
						height="14"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2.6"
						stroke-linecap="round"
					>
						<path d="M6 6l12 12M18 6L6 18" />
					</svg>
				</button>
			</div>
		{/if}
		{#if rollError}
			<span class="rbb-element-property-error" title={rollError}>⚠ {rollError}</span>
		{/if}
	{:else}
		<span class="rbb-element-property-value">{String(resolved.value?.value ?? '—')}</span>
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
	.rbb-element-property:not(:has(.rbb-element-roll)) {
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
