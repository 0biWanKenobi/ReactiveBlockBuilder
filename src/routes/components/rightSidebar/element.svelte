<script lang="ts">
	import type { Property } from '#lib/blocks/ElementBlock/ElementBlock.svelte';

	type ElementProps = {
		properties: Property[];
		onPropertyAdded: (property: Property) => void;
	};

	let { properties, onPropertyAdded }: ElementProps = $props();

	let label = $state('');
	let field = $state('');

	function addProperty(event: SubmitEvent) {
		event.preventDefault();
		if (label.trim() === '' || field.trim() === '') return;
		// Labels identify properties in the dialog, so they must be unique.
		if (properties.some((p) => p.label === label.trim())) return;
		onPropertyAdded({ label: label.trim(), field: field.trim() });
		label = '';
		field = '';
	}
</script>

<div class="panel-heading">Play mode configuration</div>
These are the elements that will be displayed in a popup when selecting the element in "Play" mode.
<div>Properties</div>

{#each properties as property (property.label)}
	<div class="property">
		<span>{property.label}</span>
		<span>{property.field}</span>
	</div>
{/each}

<form onsubmit={addProperty}>
	<input type="text" placeholder="NAME" aria-label="Property name" bind:value={label} />
	<input type="text" placeholder="FIELD" aria-label="Sheet field" bind:value={field} />
	<button class="primary" type="submit">+ Add Property</button>
</form>
