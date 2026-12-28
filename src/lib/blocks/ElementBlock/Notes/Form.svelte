<script lang="ts">
	import { prefersReducedMotion } from 'svelte/motion';
	import { slide } from 'svelte/transition';

	type FormProps = {
		id: string;
		title: string;
		content: string;
		duplicate: boolean;
		editing: string | null;
		open: boolean;
		/** Shrinks the list away so the form gets the whole modal for reading and writing. */
		maximized: boolean;
		onSave: (note: Note) => void;
	};

	type Note = {
		title: string;
		content: string;
	};

	let {
		id,
		duplicate,
		title = $bindable(),
		content = $bindable(),
		editing = $bindable(),
		open = $bindable(),
		maximized = $bindable(),
		onSave
	}: FormProps = $props();

	const duration = $derived(prefersReducedMotion.current ? 0 : 200);

	function save(event: SubmitEvent) {
		event.preventDefault();
		if (!title.trim() || duplicate) return;
		const note = { title: title.trim(), content: content.trim() };
		onSave(note);
		closeForm();
	}

	function closeForm() {
		maximized = false;
		editing = null;
		title = '';
		content = '';
		open = false;
	}
</script>

<form
	id={`${id}-form`}
	class={['form', { maximized }]}
	onsubmit={save}
	transition:slide={{ duration }}
>
	<label class="field">
		Title
		<input type="text" placeholder="e.g. Rivals" bind:value={title} />
	</label>
	<div class="field grow">
		<label for={`${id}-content`}>Contents</label>
		<div class="content">
			<textarea id={`${id}-content`} rows="4" placeholder="Write the note…" bind:value={content}
			></textarea>
			<button
				type="button"
				class="maximize"
				aria-pressed={maximized}
				aria-label={maximized ? 'Restore note list' : 'Maximize editor'}
				title={maximized ? 'Restore note list' : 'Maximize editor'}
				onclick={() => (maximized = !maximized)}
			>
				{#if maximized}
					<svg inline-src="minimize" />
				{:else}
					<svg inline-src="maximize" />
				{/if}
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

<style>
	.form {
		flex: 0 1 auto;
		min-height: 0;
		display: flex;
		flex-direction: column;
		gap: 12px;
		/* A recessed tray: --ui-bg can match the dialog behind it, so it needs the sunken tone. */
		margin-top: 16px;
		padding: 16px;
		border: 1px solid var(--ui-border-control);
		border-radius: var(--ui-radius-l);
		background: var(--ui-bg-sunken);
		transition: flex-grow 300ms ease;
	}
	.form.maximized {
		flex-grow: 1;
		margin-top: 0;
	}

	.field {
		display: flex;
		flex-direction: column;
		gap: 6px;
		font-size: var(--ui-font-size-s);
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
		font-size: var(--ui-font-size-m);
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
		font-size: var(--ui-font-size-s);
		color: var(--ui-danger);
	}
	.form-actions {
		display: flex;
		justify-content: flex-end;
		gap: 10px;
	}
	@media (prefers-reduced-motion: reduce) {
		.form {
			transition: none;
		}
	}
</style>
