<script lang="ts">
	import Dropdown from '#lib/components/Dropdown.svelte';
	import { allowedNodeTypes } from '#lib/editor/nodeTypes.ts';
	import { getViewState } from '#lib/viewState.svelte.ts';

	/** What a header adds: a stock block type or a custom block's typeId. */
	let { value = $bindable() }: { value: string } = $props();

	const viewState = getViewState();

	var blockTypesList = allowedNodeTypes.difference(new Set(['header'])) as Set<string>;

	const baseBlockTypeOptions = [...blockTypesList].map((e) => ({
		label: e,
		value: e
	}));

	const customBlockTypeOptions = $derived(
		(viewState.library?.list() ?? []).map((d) => ({
			label: d.name,
			value: d.typeId
		}))
	);

	const blockOptions = $derived([...baseBlockTypeOptions, ...customBlockTypeOptions]);
</script>

<div class="block-type">
	<Dropdown label="On add" fullWidth options={blockOptions} bind:value>
		{#snippet selected(item, className)}
			<span class={[className, 'dropdown-selected', { hint: !item.label }]}>
				{item.label || 'Type of block to insert'}
			</span>
		{/snippet}

		{#snippet option(item, { id, select, index, active, selected, className })}
			{#if customBlockTypeOptions.length && index == 0}
				<li class={[className, 'dropdown-separator', 'bottom']}>Base Blocks</li>
			{/if}
			<button
				type="button"
				role="option"
				{id}
				aria-selected={selected}
				tabindex="-1"
				onclick={() => select(item.value)}
				class={[className, 'dropdown-base-option', { highlighted: active }]}
			>
				{item.label}
			</button>
			{#if customBlockTypeOptions.length && index == baseBlockTypeOptions.length - 1}
				<li class={[className, 'dropdown-separator', 'top']}>Custom Blocks</li>
			{/if}
		{/snippet}
	</Dropdown>
</div>

<style>
	.dropdown-selected.hint {
		text-transform: none;
		color: var(--ui-text-muted);
		font-size: 0.8rem;
	}

	.dropdown-selected,
	.dropdown-base-option {
		text-transform: capitalize;
	}

	.block-type .dropdown-separator {
		pointer-events: none;
		font-weight: bold;

		&.top {
			border-top: 1px solid var(--ui-border);
		}
		&.bottom {
			border-bottom: 1px solid var(--ui-border);
		}

		border-radius: 0;
	}
</style>
