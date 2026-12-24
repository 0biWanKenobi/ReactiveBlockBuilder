<script lang="ts">
	import AddToggle from '#lib/components/AddToggle.svelte';
	import DeleteButton from '#lib/components/DeleteButton.svelte';
	import type { Note } from '../ElementBlock.svelte';
	import ElementNote from '../ElementNote.svelte';
	import ItemMenu from '../ItemMenu.svelte';
	import SearchField from '../SearchField.svelte';
	import { getState } from '../state.svelte.ts';
	import Form from './Form.svelte';

	type PanelProps = {
		id: string;
		notes: Note[];
		/** Receives the whole new list after an add, edit or removal. */
		onchange: (notes: Note[]) => void;
	};

	let { id, notes, onchange }: PanelProps = $props();

	const block = getState();
	/** Title of the one open note: opening another closes it. */
	let openNote = $state<string | null>(null);
	/** Only the note being deleted plays the removal outro, not notes hidden by search. */
	let removedNote = $state<string | null>(null);

	let noteQuery = $state('');
	const visibleNotes = $derived(notes.filter((n) => startsWith(n.title, noteQuery)));

	/** Prefix match keeps lists predictable while typing a name. */
	const startsWith = (text: string, query: string) =>
		text.toLowerCase().startsWith(query.trim().toLowerCase());

	let formOpen = $state(false);
	let formMaximized = $state(false);

	let title = $state('');
	let content = $state('');
	/** Title of the note loaded in the form, or null when adding a new one. */
	let editing = $state<string | null>(null);

	const duplicate = $derived(
		title.trim() !== editing && notes.some((n) => n.title === title.trim())
	);

	function saveNote(note: Note) {
		onchange(
			editing === null ? [...notes, note] : notes.map((n) => (n.title === editing ? note : n))
		);
	}

	function removeNote(noteTitle: string) {
		removedNote = noteTitle;
		if (editing === noteTitle) onCloseForm();
		onchange(notes.filter((n) => n.title !== noteTitle));
	}

	function onStartEditNote(note: Note) {
		title = editing = note.title;
		content = note.content;

		formOpen = true;
	}

	function onCloseForm() {
		editing = null;
		title = '';
		content = '';
		formMaximized = false;
		formOpen = false;
	}
</script>

<!-- One fixed-height column: maximize animates flex-grow only, the list area
     shrinks to nothing while the form grows into the freed space. -->
<div class="editor">
	<div class={['list-area', { collapsed: formMaximized }]} inert={formMaximized}>
		<div class="toolbar">
			<div class="search"><SearchField label="Search note" bind:value={noteQuery} /></div>
			<AddToggle
				open={formOpen}
				noun="note"
				controls={`${id}-form`}
				ontoggle={() => (formOpen ? onCloseForm() : (formOpen = true))}
			/>
		</div>

		<div class="scroll">
			<ul class="list notes-list">
				{#each visibleNotes as note (note.title)}
					<ElementNote
						{note}
						open={openNote === note.title}
						editing={editing === note.title}
						removed={removedNote === note.title}
						ontoggle={() => (openNote = openNote === note.title ? null : note.title)}
					>
						{#snippet actions()}
							{#if block.mode === 'design'}
								<button
									type="button"
									class="edit"
									aria-label={`Edit ${note.title}`}
									title="Edit"
									onclick={() => onStartEditNote(note)}
								>
									<svg inline-src="pencil" />
								</button>
								<DeleteButton
									label={`Remove ${note.title}`}
									onconfirm={() => removeNote(note.title)}
								/>
							{:else}
								<ItemMenu
									name={note.title}
									editLabel="Edit note"
									onEdit={() => onStartEditNote(note)}
									onRemove={() => removeNote(note.title)}
								/>
							{/if}
						{/snippet}
					</ElementNote>
				{:else}
					<li class="rbb-element-empty">
						{notes.length === 0 ? 'No notes yet.' : `No note starts with “${noteQuery.trim()}”.`}
					</li>
				{/each}
			</ul>
		</div>
	</div>

	{#if formOpen}
		<Form
			{id}
			bind:title
			bind:content
			{duplicate}
			bind:editing
			bind:open={formOpen}
			bind:maximized={formMaximized}
			onSave={saveNote}
		/>
	{/if}
</div>

<style>
	.editor {
		flex: 1;
		min-height: 0;
		display: flex;
		flex-direction: column;
	}

	.list-area {
		flex: 1 1 0;
		min-height: 0;
		display: flex;
		flex-direction: column;
		gap: 14px;
		overflow: hidden;
		transition:
			flex-grow 300ms ease,
			opacity 200ms ease;
	}
	.list-area.collapsed {
		flex-grow: 0;
		opacity: 0;
	}

	.toolbar {
		display: flex;
		gap: 8px;
	}

	.search {
		flex: 1;
		min-width: 0;
	}

	/* As in the property rows: the pencil only thickens on hover. */
	.edit {
		display: grid;
		place-items: center;
		width: 32px;
		height: 32px;
		padding: 0;
		border: 0;
		border-radius: 6px;
		background: transparent;
		color: var(--ui-text-faint);
		cursor: pointer;
	}
	.edit:hover {
		color: var(--ui-text);
	}
	.edit svg {
		transition: stroke-width 120ms ease;
	}
	.edit:hover svg {
		stroke-width: 2.8;
	}

	@media (prefers-reduced-motion: reduce) {
		.edit svg,
		.list-area {
			transition: none;
		}
	}
</style>
