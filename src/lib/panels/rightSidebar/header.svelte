<script lang="ts">
	import type { SheetNodeType } from '#lib';
	import type { SelectedBlock } from '#lib/types/shared';

	export type HeaderProps = {
		selected: SelectedBlock;
		deleteLabel: string;
		onEditThemeCSS?: (type: SheetNodeType) => void;
		removeSelected: () => void;
	};

	let { selected, deleteLabel, onEditThemeCSS, removeSelected }: HeaderProps = $props();
</script>

<div class="selection-heading">
	<strong>{selected.type}</strong>
	<div class="selection-actions">
		{#if onEditThemeCSS && !selected.attrs.customNode && selected.customParent === undefined}
			<button
				type="button"
				aria-label="Edit Style"
				title="Edit Style"
				onclick={() => onEditThemeCSS(selected.type)}
			>
				<svg inline-src="palette" />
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
				<svg inline-src="trash" />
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
			font-size: var(--ui-font-size-m);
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
			font-size: var(--ui-font-size-s);
			line-height: 1;
		}

		.danger-button {
			border-color: var(--ui-danger-border);
			background: var(--ui-danger-bg);
			color: var(--ui-danger);
		}
	}
</style>
