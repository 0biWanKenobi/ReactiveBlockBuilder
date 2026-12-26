<script lang="ts">
	type CheckmarkProps = {
		label: unknown | undefined;
		field: unknown | undefined;
		editAttribute: (attribute: string, value: string | boolean) => void;
	};

	let { label, field, editAttribute }: CheckmarkProps = $props();
</script>

<label class="property">
	<span>Label</span>
	<input
		type="text"
		aria-label="Selected checkmark label"
		value={String(label ?? '')}
		oninput={(event) => editAttribute('label', event.currentTarget.value)}
	/>
</label>
<label class="property">
	<span>Formula</span>
	<input
		type="text"
		aria-label="Selected checkmark formula"
		value={String(field ?? '')}
		oninput={(event) => editAttribute('field', event.currentTarget.value)}
	/>
</label>
