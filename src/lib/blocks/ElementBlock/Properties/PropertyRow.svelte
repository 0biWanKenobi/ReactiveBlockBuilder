<script lang="ts">
	import DeleteButton from '#lib/components/DeleteButton.svelte';
	import { removeRow } from '#lib/components/transitions';
	import FieldReadout from '../FieldReadout.svelte';
	import type { Property } from '../ElementBlock.svelte';
	import { getState } from '../state.svelte';

	type PropertyRowProps = {
		property: Property;
		onEdit: () => void;
		onRemove: () => void;
	};

	let { property, onEdit, onRemove }: PropertyRowProps = $props();

	const block = getState();

	let removed = $state(false);
	function onPropertyRemoved() {
		removed = true;
		onRemove();
	}
</script>

<li class="row" out:removeRow={{ removed }}>
	<div class="text">
		<strong>{property.label}</strong>
		<FieldReadout sheet={block.sheet} field={property.field} />
	</div>
	<button
		type="button"
		class="edit"
		aria-label={`Edit formula ${property.field}`}
		title="Edit formula"
		onclick={onEdit}
	>
		<svg inline-src="pencil" />
	</button>
	<DeleteButton label={`Remove ${property.label}`} onconfirm={onPropertyRemoved} />
</li>

<style>
	.row {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 8px 8px 8px 12px;
		border-radius: var(--ui-radius-m);
	}
	.row:hover {
		background: var(--ui-bg-hover);
	}

	.text {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.text strong {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: var(--ui-font-size-m);
	}

	.edit {
		border: 0;
		background-color: transparent;

		svg {
			transition: stroke-width 120ms ease;
		}
		&:hover svg {
			stroke-width: 2.8;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.edit svg {
			transition: none;
		}
	}
</style>
