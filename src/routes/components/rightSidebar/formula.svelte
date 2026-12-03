<script lang="ts">
	import Checkbox from '#lib/components/Checkbox.svelte';

	type FormulaProps = {
		fieldId: string;
		onFieldChange: (value: string) => void;
		fieldValue: string | null;
		onFieldValueChange: (value: string) => void;
		label: string;
		showLabel: boolean;
		editAttribute: (attribute: string, value: string | boolean) => void;
	};

	let {
		fieldId,
		onFieldChange,
		fieldValue,
		onFieldValueChange,
		label,
		showLabel,
		editAttribute
	}: FormulaProps = $props();
</script>

<label class="property">
	<span>Field ID</span>
	<input
		aria-label="Selected formula field"
		value={fieldId}
		oninput={(event) => onFieldChange(event.currentTarget.value)}
	/>
</label>
<label class="property">
	<span>Field Value</span>
	<input
		aria-label="Selected formula value"
		bind:value={() => fieldValue ?? '', onFieldValueChange}
	/>
</label>
<label class="property">
	<span>Label</span>
	<input
		aria-label="Selected formula label"
		value={label}
		oninput={(event) => editAttribute('label', event.currentTarget.value)}
	/>
</label>
<Checkbox
	label="Show Label"
	bind:checked={() => showLabel, (value) => editAttribute('showLabel', value)}
/>
