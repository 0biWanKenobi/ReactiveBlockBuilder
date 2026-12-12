<script lang="ts">
	import type { Note, Property } from '#lib/blocks/ElementBlock/ElementBlock.svelte';
	import NotesEditor from './notesEditor.svelte';
	import PropertiesEditor from './propertiesEditor.svelte';

	type ElementProps = {
		properties: Property[];
		notes: Note[];
		onPropertyAdded: (property: Property) => void;
		onPropertyRemoved: (label: string) => void;
		onNotesChange: (notes: Note[]) => void;
	};

	let { properties, notes, onPropertyAdded, onPropertyRemoved, onNotesChange }: ElementProps =
		$props();

	let propertiesOpen = $state(false);
	let notesOpen = $state(false);
</script>

<p class="muted">Shown in a popup when someone selects this block in Play mode.</p>
<div class="panel-heading">Play mode content</div>

<div class="open-buttons">
	{@render openButton(
		'Properties',
		properties.length,
		'M4 6h16M4 12h16M4 18h10',
		() => (propertiesOpen = true)
	)}
	{@render openButton(
		'Notes',
		notes.length,
		'M6 3h9l4 4v14H6zM9 11h7M9 15h7',
		() => (notesOpen = true)
	)}
</div>

<PropertiesEditor
	bind:open={propertiesOpen}
	{properties}
	onadd={onPropertyAdded}
	onremove={onPropertyRemoved}
/>
<NotesEditor bind:open={notesOpen} {notes} onchange={onNotesChange} />

<!-- Opens an editor modal; the counter tells how many entries it holds. -->
{#snippet openButton(name: string, count: number, icon: string, onclick: () => void)}
	<button type="button" class="open" {onclick}>
		<svg
			aria-hidden="true"
			width="16"
			height="16"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
		>
			<path d={icon} />
		</svg>
		<span class="name">{name}</span>
		<span class="count" aria-label={`${count} ${name.toLowerCase()}`}>{count}</span>
		<svg
			aria-hidden="true"
			width="16"
			height="16"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
		>
			<path d="M9 6l6 6-6 6" />
		</svg>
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
