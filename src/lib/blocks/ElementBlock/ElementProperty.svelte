<script lang="ts">
	import { resolve, type Sheet } from '#lib/formula/engine.ts';
	import type { Property } from './ElementBlock.svelte';

	type ElementPropertyProps = {
		property: Property;
		sheet: Sheet;
	};

	let { property, sheet }: ElementPropertyProps = $props();

	const resolved = $derived.by(() => {
		try {
			return { value: resolve(sheet, property.field), error: '' };
		} catch (error) {
			return { value: null, error: error instanceof Error ? error.message : String(error) };
		}
	});
	const rollable = $derived(!!resolved.value?.rollable);
</script>

<div class="rbb-element-property">
	<span class="rbb-element-property-label" title={property.label}>{property.label}</span>
	{#if resolved.error}
		<span class="rbb-element-property-error" title={resolved.error}>⚠ {resolved.error}</span>
	{:else if rollable}
		<span class="rbb-element-property-formula">{resolved.value?.expression}</span>
	{:else}
		<span class="rbb-element-property-value">{String(resolved.value?.value ?? '—')}</span>
	{/if}
</div>

<style>
	/* Structure only; appearance lives in the theme's Element stylesheet. */
	.rbb-element-property {
		display: inline-flex;
		align-items: center;
		gap: 10px;
		max-width: 100%;
		min-height: 40px;
		padding: 4px 12px;
		box-sizing: border-box;
	}
	.rbb-element-property-label,
	.rbb-element-property-formula {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.rbb-element-property-label {
		flex: none;
		max-width: 240px;
	}
</style>
