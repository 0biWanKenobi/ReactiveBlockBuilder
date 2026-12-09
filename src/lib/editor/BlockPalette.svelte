<script lang="ts">
	import { makeInstance } from '../custom-blocks/model';
	import type { CustomBlockDefinition, TypedNode } from '../custom-blocks/types';
	import { insertionSamples } from './nodes';

	let {
		show = 'all',
		customBlocks = [],
		draggable = false,
		onDragStart,
		onDragEnd,
		onEdit,
		onDelete
	}: {
		/** Sections to render; `all` stacks custom blocks under a heading. */
		show?: 'all' | 'stock' | 'custom';
		customBlocks?: CustomBlockDefinition[];
		draggable?: boolean;
		onDragStart: (event: DragEvent, block: TypedNode) => void;
		onDragEnd: () => void;
		onEdit?: (block: CustomBlockDefinition) => void;
		onDelete?: (block: CustomBlockDefinition) => void;
	} = $props();

	const stock = [
		{ key: 'container', icon: '▦', title: 'Container' },
		{ key: 'textBlock', icon: '¶', title: 'Text' },
		{ key: 'formula', icon: 'ƒ', title: 'Formula' },
		{ key: 'image', icon: '▧', title: 'Image' },
		{ key: 'checkmark', icon: '☑', title: 'Checkmark' },
		{ key: 'element', icon: '⬢', title: 'Element' }
	] as const;

	function instance(block: CustomBlockDefinition): TypedNode {
		return makeInstance($state.snapshot(block));
	}
</script>

{#if show !== 'custom'}
	<div class="palette">
		{#each stock as entry (entry.key)}
			<button
				class="tile"
				{draggable}
				ondragstart={(event) => onDragStart(event, structuredClone(insertionSamples[entry.key]))}
				ondragend={onDragEnd}
			>
				<span class="symbol">{entry.icon}</span>{entry.title}
			</button>
		{/each}
	</div>
{/if}

{#if show !== 'stock' && customBlocks.length}
	{#if show === 'all'}<div class="panel-heading heading">Custom blocks</div>{/if}
	<div class="palette">
		{#each customBlocks as definition (definition.typeId)}
			<div class="custom-tile">
				<button
					class="tile"
					{draggable}
					ondragstart={(event) => onDragStart(event, instance(definition))}
					ondragend={onDragEnd}
				>
					<span class="symbol">⬡</span>{definition.name}
				</button>
				{#if onEdit}
					<button
						class="edit"
						aria-label={`Edit ${definition.name}`}
						title={`Edit ${definition.name}`}
						onclick={() => onEdit?.(definition)}
					>
						✎
					</button>
				{/if}
				{#if onDelete}
					<button
						class="delete danger-button"
						aria-label={`Delete ${definition.name}`}
						title={`Delete ${definition.name}`}
						onclick={() => onDelete?.(definition)}
					>
						×
					</button>
				{/if}
			</div>
		{/each}
	</div>
{/if}

<style>
	.palette {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 8px;
		margin-top: 9px;
	}
	.heading {
		margin-top: 22px;
	}
	.tile {
		width: 100%;
		min-height: 73px;
		display: flex;
		align-items: center;
		justify-content: center;
		flex-direction: column;
		gap: 7px;
		padding: 12px 5px;
	}
	.tile[draggable='true'] {
		cursor: grab;
	}
	.symbol {
		font-family: Georgia, serif;
		font-size: 1.5rem;
		color: var(--ui-text-accent);
	}
	.custom-tile {
		position: relative;
		min-width: 0;
	}
	.edit {
		position: absolute;
		right: 5px;
		top: 5px;
		padding: 3px 6px;
		opacity: 0;
	}
	.custom-tile:hover .edit,
	.edit:focus-visible {
		opacity: 1;
	}
	.delete {
		position: absolute;
		right: 5px;
		bottom: 5px;
		padding: 2px 7px;
		opacity: 0;
	}
	.custom-tile:hover .delete,
	.delete:focus-visible {
		opacity: 1;
	}
</style>
