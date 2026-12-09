<script lang="ts">
	import type { Property } from '#lib/blocks/ElementBlock/ElementBlock.svelte';

	type ElementProps = {
		properties: Property[];
		onPropertyAdded: (property: Property) => void;
	};

	let { properties, onPropertyAdded }: ElementProps = $props();

	const formulas = $derived(properties.filter((p) => p.type === 'formula'));
	let addedFormulaLabel = $state('');

	function addFormula() {
		if (addedFormulaLabel.trim() === '') return;
		const newFormula = { label: addedFormulaLabel, value: '', type: 'formula' as const };
		onPropertyAdded(newFormula);
		addedFormulaLabel = '';
	}
</script>

<div class="panel-heading">Play mode configuration</div>
These are the elements that will be displayed in a popup when selecting the element in "Play" mode.
<div>Formulas</div>

{#each formulas as formula, id (id)}
	<div class="property">
		<span>{formula.label}</span>
		<span>{formula.value}</span>
	</div>
{/each}

<input type="text" placeholder="NAME" bind:value={addedFormulaLabel} />
<button class="primary" type="submit" onclick={addFormula}>+ Add Formula</button>

<div>Notes</div>
