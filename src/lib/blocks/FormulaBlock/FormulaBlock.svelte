<script lang="ts">
	import type { Sheet } from '#lib/formula/engine';
	import { formatValue, rollField, rollsOnClick } from '#lib/formula/fields';
	import { resolveFormula } from '#lib/formula/resolver';
	import type { ViewState } from '#lib/viewState.svelte';
	import RollPopover from './RollPopover.svelte';
	import RollTip from './RollTip.svelte';

	type Attrs = { field: string; label: string; showLabel: boolean };

	let { attrs, sheet, viewState }: { attrs: Attrs; sheet: Sheet; viewState: ViewState } = $props();

	const evaluated = $derived(resolveFormula({ sheet, field: attrs.field }));
	const hasDice = $derived(evaluated.value?.rollable);
	const shownValue = $derived.by(() => {
		const value = evaluated.value;
		if (value?.rollable) return value.expression;
		return value ? formatValue(sheet[attrs.field], value.value) : '—';
	});
	/** The value is the control: only in Play mode, and only when the formula rolls on click. */
	const clickable = $derived(
		viewState.mode === 'play' && !evaluated.error && rollsOnClick(sheet, attrs.field, hasDice)
	);
	/** What a tap rolls: its own dice, or its base die plus this value. */
	const rolled = $derived.by(() => {
		const field = sheet[attrs.field];
		const own = evaluated.value;
		const ownText = own?.rollable ? own.expression : String(own?.value ?? '');
		if (field?.roll !== 'bonus' || !field.baseDie) return ownText;
		const base = resolveFormula({ sheet, field: field.baseDie }).value;
		const baseText = base?.rollable ? base.expression : field.baseDie;
		return `${baseText} + ${ownText}`;
	});
	const name = $derived(attrs.showLabel && attrs.label ? attrs.label : attrs.field);

	let open = $state(false);
	let trigger = $state<HTMLButtonElement>();

	$effect(() => {
		if (!clickable) open = false;
	});
</script>

<span class="rbb-formula" title={clickable ? undefined : attrs.field}>
	{#if attrs.showLabel && attrs.label}<span class="rbb-formula-label">{attrs.label}:</span>{/if}
	{#if evaluated.error}
		<span class="rbb-formula-error" title={evaluated.error}>
			⚠ {!attrs.field ? 'Set a Formula Name to show it here' : evaluated.error}
		</span>
	{:else if clickable}
		<span class="anchor">
			<button
				bind:this={trigger}
				class="rbb-formula-value rbb-formula-roll"
				type="button"
				data-action="roll"
				aria-label={`Roll ${name}: ${rolled}`}
				aria-expanded={open}
				onclick={() => (open = !open)}
			>
				{shownValue}
			</button>
			<RollTip text={`Roll ${attrs.field}: ${rolled}`} />
			{#if open}
				<RollPopover
					title={name}
					expression={rolled}
					roll={() => rollField(sheet, attrs.field)}
					onclose={() => (open = false)}
					trigger={trigger!}
				/>
			{/if}
		</span>
	{:else}
		<span class="rbb-formula-value">{shownValue}</span>
	{/if}
</span>

<style>
	/* Structure only; appearance, including the --rbb-roll-* variables, lives in the
	   theme's Formula stylesheet. */
	.anchor {
		position: relative;
		anchor-name: --rbb-roll-tip;
		anchor-scope: --rbb-roll-tip;
		display: inline-flex;
	}
</style>
