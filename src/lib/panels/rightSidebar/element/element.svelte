<script lang="ts">
	import type { ElementClick, Note, Property } from '#lib/blocks/ElementBlock/ElementBlock.svelte';
	import type { DetailsTab } from '#lib/blocks/ElementBlock/ElementTabs.svelte';
	import ElementDialog from '#lib/blocks/ElementBlock/ElementDialog.svelte';
	import { getSheet } from '#lib/editor/editor.svelte';
	import { getViewState } from '#lib/viewState.svelte';
	import ClickSettings from './clickSettings.svelte';

	type ElementProps = {
		properties: Property[];
		notes: Note[];
		clickAction: ElementClick;
		rollField: string;
		onClickChange: (action: ElementClick) => void;
		onRollFieldChange: (id: string) => void;
		onPropertiesChange: (properties: Property[]) => void;
		onNotesChange: (notes: Note[]) => void;
	};

	let {
		properties,
		notes,
		clickAction,
		rollField,
		onClickChange,
		onRollFieldChange,
		onPropertiesChange,
		onNotesChange
	}: ElementProps = $props();

	const sheet = getSheet();
	const viewState = getViewState();

	/** The same details dialog as in Play mode, with edit and remove on every row. */
	let tab = $state<DetailsTab>('properties');
	let closeDetails = $state(() => {});

	function openDetails(next: DetailsTab) {
		tab = next;
		closeDetails = viewState.showDialog(details);
	}
</script>

<p class="muted">Shown in the details popup in Play mode.</p>
<div class="panel-heading">Play mode content</div>

<div class="open-buttons">
	{@render openButton('Properties', properties.length, 'list', () => openDetails('properties'))}
	{@render openButton('Notes', notes.length, 'note', () => openDetails('notes'))}
</div>

<ClickSettings {properties} {clickAction} {rollField} {onClickChange} {onRollFieldChange} />

{#snippet details()}
	<ElementDialog
		{sheet}
		mode="design"
		{properties}
		{notes}
		bind:tab
		onpropertieschange={onPropertiesChange}
		onnoteschange={onNotesChange}
		onclose={closeDetails}
	/>
{/snippet}

<!-- Opens an editor modal; the counter tells how many entries it holds. -->
{#snippet openButton(name: string, count: number, icon: 'list' | 'note', onclick: () => void)}
	<button type="button" class="open" {onclick}>
		<!-- inline-src must be a literal, so each icon gets its own branch. -->
		{#if icon === 'list'}
			<svg inline-src="list" />
		{:else}
			<svg inline-src="note" />
		{/if}
		<span class="name">{name}</span>
		<span class="count" aria-label={`${count} ${name.toLowerCase()}`}>{count}</span>
		<svg inline-src="chevron-right" />
	</button>
{/snippet}

<style>
	.panel-heading {
		margin-bottom: 12px;
	}
	.open-buttons {
		display: flex;
		flex-direction: column;
		gap: 10px;
	}
	.open {
		display: flex;
		align-items: center;
		gap: 10px;
		width: 100%;
		min-height: 44px;
		font-weight: 700;
		text-align: left;
	}
	.name {
		flex: 1;
	}
	.count {
		display: inline-grid;
		place-items: center;
		min-width: 24px;
		height: 22px;
		padding: 0 7px;
		box-sizing: border-box;
		border-radius: 999px;
		background: var(--ui-accent);
		color: var(--ui-text-on-accent);
		font-size: var(--ui-font-size-s);
		font-weight: 800;
	}
</style>
