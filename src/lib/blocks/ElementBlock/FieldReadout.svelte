<script lang="ts">
	import type { Sheet } from '#lib/formula/engine';
	import { resolveFormula } from '#lib/formula/resolver';

	type FieldReadoutProps = {
		sheet: Sheet;
		field: string;
	};

	let { sheet, field }: FieldReadoutProps = $props();

	const resolution = $derived(resolveFormula({ sheet, field }));
	const shown = $derived(
		resolution.value?.expression ?? resolution.value?.value ?? resolution.error
	);
</script>

<!-- The field and what it resolves to, fused into one segmented token. -->
<span class="readout" class:error={!!resolution.error} title={resolution.error || undefined}>
	<span class="field">{field}</span>
	<span class="value" class:rollable={resolution.value?.rollable}>{shown}</span>
</span>

<style>
	.readout {
		display: inline-flex;
		align-self: flex-start;
		max-width: 100%;
		overflow: hidden;
		border: 1px solid var(--ui-border-control);
		border-radius: var(--ui-radius-s);
		font-size: var(--ui-font-size-xs);
	}
	.field,
	.value {
		padding: 1px 6px;
		white-space: nowrap;
	}
	.field {
		flex: none;
		font-family: ui-monospace, 'Cascadia Code', Consolas, monospace;
		background: var(--ui-bg-sunken);
		color: var(--ui-text-muted);
	}
	.value {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		padding-inline: 8px;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		background: var(--ui-bg-panel);
		color: var(--ui-text);
	}
	.rollable {
		font-family: ui-monospace, 'Cascadia Code', Consolas, monospace;
		font-weight: 600;
		color: var(--ui-text-accent);
	}
	.error {
		border-color: var(--ui-danger-border);
	}
	.error .value {
		font-weight: 600;
		background: var(--ui-danger-bg);
		color: var(--ui-danger);
	}
</style>
