<script lang="ts">
	import type { SelectedBlock } from './types';
	import paletteIcon from '#lib/icons/palette.svg';
	import trashIcon from '#lib/icons/trash.svg';
	import type { SheetNodeType } from '#lib';

	export type HeaderProps = {
		selected: SelectedBlock;
		deleteLabel: string;
		onEditThemeCSS: (type: SheetNodeType) => void;
		removeSelected: () => void;
	};

	let { selected, deleteLabel, onEditThemeCSS, removeSelected }: HeaderProps = $props();
</script>

<div class="selection-heading">
	<strong>{selected.type}</strong>
	<div class="selection-actions">
		{#if !selected.attrs.customNode && selected.customParent === undefined}
			<button
				type="button"
				aria-label="Edit Style"
				title="Edit Style"
				onclick={() => onEditThemeCSS(selected.type)}
			>
				<span class="action-icon" style:mask-image={`url("${paletteIcon}")`} aria-hidden="true"
				></span>
			</button>
		{/if}
		{#if selected.customParent === undefined}
			<button
				type="button"
				class="danger-button"
				aria-label={deleteLabel}
				title={deleteLabel}
				onclick={removeSelected}
			>
				<span class="action-icon" style:mask-image={`url("${trashIcon}")`} aria-hidden="true"
				></span>
			</button>
		{/if}
	</div>
</div>

<style>
	.selection-heading {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
		margin: 18px 0;

		strong {
			font-size: 0.85rem;
		}
	}

	.selection-heading .selection-actions {
		display: flex;
		align-items: center;
		gap: 4px;
		flex-shrink: 0;
	}

	.selection-actions {
		button {
			display: grid;
			place-items: center;
			box-sizing: border-box;
			width: 32px;
			height: 32px;
			padding: 0;
			color: var(--ui-text-accent);
			font-size: 12px;
			line-height: 1;
		}

		.danger-button {
			border-color: var(--ui-danger-border);
			background: var(--ui-danger-bg);
			color: var(--ui-danger);
		}
	}
</style>
