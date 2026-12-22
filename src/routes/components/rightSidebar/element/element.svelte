<script lang="ts">
	import type { ElementClick, Note, Property } from '#lib/blocks/ElementBlock/ElementBlock.svelte';
	import ClickSettings from './clickSettings.svelte';
	import NotesEditor from './notesEditor.svelte';
	import PropertiesEditor from './propertiesEditor.svelte';

	type ElementProps = {
		properties: Property[];
		notes: Note[];
		clickAction: ElementClick;
		rollField: string;
		onClickChange: (action: ElementClick) => void;
		onRollFieldChange: (id: string) => void;
		onPropertyAdded: (property: Property) => void;
		onPropertyRemoved: (label: string) => void;
		onPropertyChanged: (oldLabel: string, property: Property) => void;
		onNotesChange: (notes: Note[]) => void;
	};

	let {
		properties,
		notes,
		clickAction,
		rollField,
		onClickChange,
		onRollFieldChange,
		onPropertyAdded,
		onPropertyRemoved,
		onPropertyChanged,
		onNotesChange
	}: ElementProps = $props();

	let propertiesOpen = $state(false);
	let notesOpen = $state(false);
</script>

<p class="muted">Shown in the details popup in Play mode.</p>
<div class="panel-heading">Play mode content</div>

<div class="open-buttons">
	{@render openButton('Properties', properties.length, 'list', () => (propertiesOpen = true))}
	{@render openButton('Notes', notes.length, 'note', () => (notesOpen = true))}
</div>

<ClickSettings {properties} {clickAction} {rollField} {onClickChange} {onRollFieldChange} />

<PropertiesEditor
	bind:open={propertiesOpen}
	{properties}
	onAdd={onPropertyAdded}
	onRemove={onPropertyRemoved}
	onEdit={onPropertyChanged}
/>
<NotesEditor bind:open={notesOpen} {notes} onchange={onNotesChange} />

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
		color: var(--ui-text);
		font-size: 0.75rem;
		font-weight: 800;
	}
</style>
