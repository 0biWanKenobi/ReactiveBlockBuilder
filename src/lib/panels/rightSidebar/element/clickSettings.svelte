<script lang="ts">
	import { prefersReducedMotion } from 'svelte/motion';
	import { slide } from 'svelte/transition';
	import type { ElementClick, Property } from '#lib/blocks/ElementBlock/ElementBlock.svelte';
	import Dropdown from '#lib/components/Dropdown.svelte';
	import { getSheet } from '#lib/editor/editor.svelte';
	import { canRoll } from '#lib/formula/fields';
	import { resolveFormula } from '#lib/formula/resolver';
	import RollPicker from './rollPicker.svelte';

	type ClickSettingsProps = {
		properties: Property[];
		clickAction: ElementClick;
		rollField: string;
		onClickChange: (action: ElementClick) => void;
		onRollFieldChange: (id: string) => void;
	};

	let { properties, clickAction, rollField, onClickChange, onRollFieldChange }: ClickSettingsProps =
		$props();

	const sheet = getSheet();

	const duration = $derived(prefersReducedMotion.current ? 0 : 200);

	const clickOptions = [
		{ label: 'Show properties', value: 'properties' },
		{ label: 'Show notes', value: 'notes' },
		{ label: 'Roll formula', value: 'roll' },
		{ label: 'Do nothing', value: 'nothing' }
	] as const satisfies readonly { label: string; value: ElementClick }[];

	const expression = (id: string) => {
		const value = resolveFormula({ sheet, field: id }).value;
		return value?.rollable ? value.expression : id;
	};
	/** This element's own rollable properties first, then every other formula that rolls. */
	const rollGroups = $derived.by(() => {
		const own = [...new Set(properties.map((property) => property.field))].filter((id) =>
			canRoll(sheet, id)
		);
		const others = Object.keys(sheet).filter((id) => !own.includes(id) && canRoll(sheet, id));
		const options = (ids: string[]) => ids.map((id) => ({ id, expression: expression(id) }));
		return [
			{ name: 'In this element', options: options(own) },
			{ name: 'Other formulas', options: options(others) }
		];
	});
	const rollReady = $derived(!!rollField && canRoll(sheet, rollField));
	const clickHint = $derived(
		clickAction === 'roll'
			? rollReady
				? `Tapping rolls ${rollField} (${expression(rollField)}). Properties and notes stay one tap away: the roll result has a Details button.`
				: 'Pick the formula to roll. Until then, tapping shows the properties.'
			: clickAction === 'notes'
				? 'Tapping opens the details on the Notes tab.'
				: clickAction === 'nothing'
					? 'Tapping does nothing. Rollable formulas inside the element still roll on their own.'
					: 'Tapping opens the details on the Properties tab.'
	);
</script>

<div class="panel-heading click-heading">On click</div>
<div class="click">
	<Dropdown
		label="On click"
		fullWidth
		options={clickOptions}
		bind:value={() => clickAction, (value) => onClickChange(value)}
	/>
	{#if clickAction === 'roll'}
		<div class="roll" transition:slide={{ duration }}>
			<RollPicker value={rollField} groups={rollGroups} onchange={onRollFieldChange} />
		</div>
	{/if}
	<p class={['muted', 'hint', { warning: clickAction === 'roll' && !rollReady }]}>{clickHint}</p>
</div>

<style>
	.panel-heading {
		margin-bottom: 12px;
	}
	.click-heading {
		margin-top: 22px;
	}
	.click {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
	.roll {
		/* Room for the picker's focus ring inside the slide's clipping. */
		padding: 4px;
		margin: -4px;
	}
	.hint {
		margin: 0;
		font-size: var(--ui-font-size-s);
	}
	.hint.warning {
		color: var(--ui-danger);
	}
</style>
