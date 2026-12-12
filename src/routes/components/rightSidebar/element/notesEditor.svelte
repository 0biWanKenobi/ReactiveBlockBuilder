<script lang="ts">
	import { prefersReducedMotion } from 'svelte/motion';
	import { slide } from 'svelte/transition';
	import type { Note } from '#lib/blocks/ElementBlock/ElementBlock.svelte';
	import SearchField from '#lib/blocks/ElementBlock/SearchField.svelte';
	import AddToggle from '#lib/components/AddToggle.svelte';
	import DeleteButton from '#lib/components/DeleteButton.svelte';
	import Dialog from '#lib/components/Dialog.svelte';
	import { removeRow } from '#lib/components/transitions';

	type NotesEditorProps = {
		open: boolean;
		notes: Note[];
		onchange: (notes: Note[]) => void;
	};

	let { open = $bindable(), notes, onchange }: NotesEditorProps = $props();

	const id = $props.id();
	let query = $state('');
	/** The form stays hidden until the + button or an edit asks for it. */
	let formOpen = $state(false);
	/** Title of the note loaded in the form, or null when adding a new one. */
	let editing = $state<string | null>(null);
	let title = $state('');
	let content = $state('');
	/** Shrinks the list away so the form gets the whole modal for reading and writing. */
	let maximized = $state(false);
	/** Only the row being deleted plays the removal outro, not rows hidden by search. */
	let removedTitle = $state('');

	const visible = $derived(
		notes.filter((n) => n.title.toLowerCase().startsWith(query.trim().toLowerCase()))
	);
	const duplicate = $derived(
		title.trim() !== editing && notes.some((n) => n.title === title.trim())
	);
	const duration = $derived(prefersReducedMotion.current ? 0 : 200);

	function closeForm() {
		formOpen = false;
		maximized = false;
		editing = null;
		title = '';
		content = '';
	}

	function edit(note: Note) {
		editing = note.title;
		title = note.title;
		content = note.content;
		formOpen = true;
	}

	function save(event: SubmitEvent) {
		event.preventDefault();
		if (!title.trim() || duplicate) return;
		const note = { title: title.trim(), content: content.trim() };
		onchange(
			editing === null ? [...notes, note] : notes.map((n) => (n.title === editing ? note : n))
		);
		closeForm();
	}

	function remove(noteTitle: string) {
		removedTitle = noteTitle;
		if (editing === noteTitle) closeForm();
		onchange(notes.filter((n) => n.title !== noteTitle));
	}
</script>

<Dialog bind:open variant="ui" labelledBy={`${id}-title`} actions={done}>
	{#snippet header()}
		<h2 id={`${id}-title`}>Notes</h2>
		<span class="count">{notes.length} {notes.length === 1 ? 'note' : 'notes'}</span>
	{/snippet}

	<div class={['editor', { maximized }]}>
		<div class="list-area" inert={maximized}>
			<div class="toolbar">
				<div class="search"><SearchField label="Search note" bind:value={query} /></div>
				<AddToggle
					open={formOpen}
					noun="note"
					controls={`${id}-form`}
					ontoggle={() => (formOpen ? closeForm() : (formOpen = true))}
				/>
			</div>
			<ul class="rows">
				{#each visible as note (note.title)}
					<li
						class={['row', { editing: editing === note.title }]}
						out:removeRow={{ removed: removedTitle === note.title }}
					>
						<div class="text">
							<strong>{note.title}</strong>
							<span>{note.content}</span>
						</div>
						<button
							type="button"
							class="icon"
							aria-label={`Edit ${note.title}`}
							title="Edit"
							onclick={() => edit(note)}
						>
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
								<path d="M4 20h4L19 9l-4-4L4 16z" />
								<path d="M13.5 6.5l4 4" />
							</svg>
						</button>
						<DeleteButton label={`Remove ${note.title}`} onconfirm={() => remove(note.title)} />
					</li>
				{:else}
					<li class="empty">
						{notes.length === 0 ? 'No notes yet.' : `No note starts with “${query.trim()}”.`}
					</li>
				{/each}
			</ul>
		</div>

		{#if formOpen}
			<form id={`${id}-form`} class="form" onsubmit={save} transition:slide={{ duration }}>
				<label class="field">
					Title
					<input placeholder="e.g. Rivals" bind:value={title} />
				</label>
				<div class="field grow">
					<label for={`${id}-content`}>Contents</label>
					<div class="content">
						<textarea
							id={`${id}-content`}
							rows="4"
							placeholder="Write the note…"
							bind:value={content}></textarea>
						<button
							type="button"
							class="maximize"
							aria-pressed={maximized}
							aria-label={maximized ? 'Restore note list' : 'Maximize editor'}
							title={maximized ? 'Restore note list' : 'Maximize editor'}
							onclick={() => (maximized = !maximized)}
						>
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
								{#if maximized}
									<path d="M10 4v6H4M14 20v-6h6M10 10L4 4M14 14l6 6" />
								{:else}
									<path d="M14 4h6v6M10 20H4v-6M20 4l-6 6M4 20l6-6" />
								{/if}
							</svg>
						</button>
					</div>
				</div>
				{#if duplicate}
					<p class="hint" role="status">A note titled “{title.trim()}” already exists.</p>
				{/if}
				<div class="form-actions">
					<button type="button" onclick={closeForm}>Cancel</button>
					<button class="primary" type="submit" disabled={!title.trim() || duplicate}>
						{editing === null ? 'Add note' : 'Save note'}
					</button>
				</div>
			</form>
		{/if}
	</div>
</Dialog>

{#snippet done()}
	<button type="button" onclick={() => (open = false)}>Done</button>
{/snippet}

<style>
	h2 {
		margin: 0;
		font-size: 1.05rem;
	}
	.count {
		font-size: 0.75rem;
		color: var(--ui-text-faint);
	}
	/* Sized to what the header and actions leave free (~240px of dialog chrome),
	   so the modal never scrolls: the list shrinks while the form is open. */
	.editor {
		display: flex;
		flex-direction: column;
		height: min(38rem, calc(100dvh - 240px));
	}
	/* Maximize animates flex-grow only: the list shrinks to nothing while the form grows. */
	.list-area {
		flex: 1 1 0;
		min-height: 0;
		display: flex;
		flex-direction: column;
		gap: 10px;
		overflow: hidden;
		transition:
			flex-grow 300ms ease,
			opacity 200ms ease;
	}
	.maximized .list-area {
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
	.form {
		flex: 0 1 auto;
		min-height: 0;
		display: flex;
		flex-direction: column;
		gap: 12px;
		/* An inset panel, set apart from the list rather than just divided from it. */
		margin-top: 16px;
		padding: 14px;
		border: 1px solid var(--ui-border);
		border-radius: var(--ui-radius-l);
		background: var(--ui-bg);
		transition: flex-grow 300ms ease;
	}
	.maximized .form {
		flex-grow: 1;
		margin-top: 0;
	}
	.rows {
		flex: 1;
		min-height: 0;
		overflow: hidden auto;
		margin: 0;
		padding: 0 4px;
		list-style: none;
	}
	.row {
		display: flex;
		align-items: flex-start;
		gap: 4px;
		padding: 10px 8px 10px 12px;
		border-radius: var(--ui-radius-m);
	}
	.row:hover,
	.row.editing {
		background: var(--ui-bg-hover);
	}
	.row.editing {
		box-shadow: inset 0 0 0 1px var(--ui-border-control);
	}
	.text {
		flex: 1;
		min-width: 0;
	}
	.text strong {
		display: block;
		font-size: 0.82rem;
	}
	.text span {
		display: -webkit-box;
		-webkit-box-orient: vertical;
		line-clamp: 2;
		-webkit-line-clamp: 2;
		overflow: hidden;
		margin-top: 3px;
		font-size: 0.75rem;
		line-height: 1.5;
		color: var(--ui-text-muted);
	}
	.icon {
		display: grid;
		place-items: center;
		width: 32px;
		height: 32px;
		padding: 0;
		border: 0;
		background: transparent;
		color: var(--ui-text-faint);
	}
	.icon:hover {
		color: var(--ui-text);
	}
	.icon svg {
		transition: stroke-width 120ms ease;
	}
	.icon:hover svg {
		stroke-width: 2.8;
	}
	.empty {
		padding: 8px 12px;
		font-size: 0.8rem;
		font-style: italic;
		color: var(--ui-text-faint);
	}
	.field {
		display: flex;
		flex-direction: column;
		gap: 6px;
		font-size: 0.75rem;
		font-weight: 700;
		color: var(--ui-text-muted);
	}
	.field input {
		font-weight: 400;
	}
	/* The contents box is the part that gives way when space is short. */
	.grow,
	.content {
		flex: 1 1 auto;
		min-height: 0;
	}
	.content {
		position: relative;
		display: flex;
		flex-direction: column;
	}
	textarea {
		flex: 1;
		box-sizing: border-box;
		width: 100%;
		min-height: 4.5rem;
		padding: 8px 40px 8px 8px;
		border: 1px solid var(--ui-border-control);
		border-radius: var(--ui-radius-m);
		background: var(--ui-bg-panel);
		color: var(--ui-text);
		font: inherit;
		font-weight: 400;
		font-size: 0.8rem;
		line-height: 1.5;
		resize: none;
		outline-color: var(--ui-focus);
	}
	.maximize {
		position: absolute;
		right: 14px; /* clear of the textarea scrollbar (10px) */
		bottom: 6px;
		display: grid;
		place-items: center;
		width: 30px;
		height: 30px;
		padding: 0;
		border: 0;
		background: var(--ui-bg);
		color: var(--ui-text-muted);
	}
	.maximize:hover {
		background: var(--ui-bg-hover);
		color: var(--ui-text);
	}
	.hint {
		margin: 0;
		font-size: 0.75rem;
		color: var(--ui-danger);
	}
	.form-actions {
		display: flex;
		justify-content: flex-end;
		gap: 10px;
	}
	@media (prefers-reduced-motion: reduce) {
		.list-area,
		.form,
		.icon svg {
			transition: none;
		}
	}
</style>
