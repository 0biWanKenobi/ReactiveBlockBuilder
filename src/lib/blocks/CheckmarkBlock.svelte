<script lang="ts">
	import { resolve, type Sheet } from '../formula/engine';

	let { field, label, sheet }: { field: string; label?: string; sheet: Sheet } = $props();

	const source = $derived(sheet[field]?.formula.trim());
	let checked = $derived.by(() => {
		try {
			const resolved = resolve(sheet, field);
			if (resolved.rollable) return false;
			if (typeof resolved.value !== 'boolean') return false;
			return resolved.value;
		} catch (error) {
			return false;
		}
	});

	const disabled = $derived(source !== 'true' && source !== 'false');

	function toggle(event: Event & { currentTarget: HTMLInputElement }) {
		if (disabled) return;
		sheet[field].formula = String(event.currentTarget.checked);
	}
</script>

<label inert={disabled} class="rbb-checkmark-label" class:notext={!label}>
	<span class="rbb-checkmark-text">
		{label}
	</span>
	<input type="checkbox" class="custom-cb" {checked} onchange={toggle} />
</label>
<span class="checkmark"></span>

<style>
	.rbb-checkmark-label {
		pointer-events: none;
		&.notext {
			column-gap: 0;
		}

		.custom-cb {
			pointer-events: auto;
		}
	}
</style>
