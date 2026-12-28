<script lang="ts">
	import FieldReadout from '#lib/blocks/ElementBlock/FieldReadout.svelte';
	import SearchField from '#lib/blocks/ElementBlock/SearchField.svelte';
	import AddToggle from '#lib/components/AddToggle.svelte';
	import { getSheet } from '#lib/editor/editor.svelte';
	import type { Field, FormulaView } from '#lib/formula/engine';
	import {
		baseDieCandidates,
		DEFAULT_DOT,
		draftRollable,
		formulaProblem
	} from '#lib/formula/fields';
	import Dialog from '#lib/components/Dialog.svelte';
	import type { FormulaSelectorRequest } from '#lib/viewState.svelte';
	import NameInput from './shared/nameInput.svelte';
	import { RollDraft } from './shared/rollDraft.svelte';
	import RollSettings from './shared/rollSettings.svelte';
	import type { FormulaStatus } from './types';
	import ValueInput from './shared/valueInput.svelte';
	import ViewSettings from './shared/viewSettings.svelte';
	import type { Editor } from '@tiptap/core';
	import { prefersReducedMotion } from 'svelte/motion';
	import { fly } from 'svelte/transition';

	type FormulaSelectorProps = FormulaSelectorRequest & {
		editor: Editor;
	};

	let { editor, onconfirm, oncancel }: FormulaSelectorProps = $props();
	const sheet = getSheet();
	const id = $props.id();

	const duration = $derived(prefersReducedMotion.current ? 0 : 200);

	let query = $state('');
	let selected = $state('');

	const matches = $derived(
		Object.keys(sheet)
			.filter((id) => id.toLowerCase().startsWith(query.trim().toLowerCase()))
			.sort()
	);

	let formOpen = $state(false);
	let formulaName = $state('');
	let nameError = $state('');

	let formula = $state('');
	/** "confirmed": the engine accepted this text; formulas are only saved once confirmed. */
	let status = $state<FormulaStatus>('dirty');
	let problem = $state('');
	const rollDraft = new RollDraft(
		{
			formula: '',
			id: ''
		},
		() => draftRollable(sheet, formula),
		() => baseDieCandidates(sheet, '')
	);

	let view = $state<FormulaView>('normal');
	let dot = $state(DEFAULT_DOT);

	function check(): boolean {
		problem = formulaProblem(sheet, formula, formulaName, '');
		status = problem ? 'error' : 'confirmed';
		return !problem;
	}

	function closeForm() {
		formOpen = false;
	}

	function openForm() {
		formOpen = true;
	}

	/** Add acts on what is shown: the new formula while the form is open, else the picked one. */
	const canAdd = $derived(
		formOpen ? !!formulaName && !nameError && rollDraft.baseDieValid : !!selected
	);

	/** Saves the new formula as the formula dialog does; false while it is not valid. */
	function createFormula(): boolean {
		if (status !== 'confirmed' && !check()) return false;
		const field: Field = { id: formulaName, formula: formula.trim() };
		rollDraft.applyTo(field);
		if (view !== 'normal') field.view = view;
		if (view === 'dots') field.dot = dot || DEFAULT_DOT;
		sheet[formulaName] = field;
		return true;
	}

	function add() {
		if (!formOpen) onconfirm(selected);
		else if (createFormula()) onconfirm(formulaName);
	}
</script>

<!-- Closing by Escape or the backdrop counts as cancelling. -->
<Dialog
	variant="sheet"
	labelledBy={`${id}-title`}
	bind:open={() => true, (open) => !open && oncancel()}
>
	{#snippet header()}
		<h2 id={`${id}-title`}>Select formula</h2>
	{/snippet}
	{#snippet actions()}
		<button type="button" class="rbb-dialog-button" onclick={oncancel}>Cancel</button>
		<button type="button" class="rbb-dialog-button primary" disabled={!canAdd} onclick={add}>
			{formOpen ? 'Create and add' : 'Add'}
		</button>
	{/snippet}

	<div class="selector">
		<div class="toolbar">
			<div class="search"><SearchField label="Search formula" bind:value={query} /></div>
			<AddToggle
				open={formOpen}
				noun="formula"
				controls={`${id}-form`}
				ontoggle={() => (formOpen ? closeForm() : openForm())}
			/>
		</div>

		<!-- The form and the results share one fixed-height frame, so switching
	     between them never resizes the dialog. -->
		<div class="frame">
			{#if formOpen}
				<div class="form" id={`${id}-form`} transition:fly={{ x: 16, duration }}>
					<NameInput
						doc={editor.state.doc}
						{sheet}
						original=""
						bind:name={formulaName}
						bind:nameError
					/>
					<ValueInput bind:formula bind:status {problem} {check} />
					<RollSettings draft={rollDraft} {sheet} />
					<ViewSettings bind:view bind:dot />
				</div>
			{:else}
				<div
					class="choices"
					role="radiogroup"
					aria-label="Formulas"
					transition:fly={{ x: -16, duration }}
				>
					{#each matches as matchId (matchId)}
						<label class="choice">
							<input type="radio" name={`${id}-formula`} value={matchId} bind:group={selected} />
							<FieldReadout {sheet} field={matchId} />
						</label>
					{:else}
						<p class="empty">No formula starts with “{query.trim()}”.</p>
					{/each}
				</div>
			{/if}
		</div>
	</div>
</Dialog>

<style>
	.rbb-dialog-button:disabled {
		opacity: 0.5;
		cursor: default;
	}
	.selector {
		display: flex;
		flex-direction: column;
		gap: 16px;
	}
	/* Same toolbar as the sidebars' formula, property and note lists. */
	.toolbar {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	.search {
		flex: 1;
		min-width: 0;
	}
	/* Never taller than the header, toolbar and actions leave on short screens.
	   Both panels share its one grid cell; each scrolls inside if it must. */
	.frame {
		display: grid;
		grid-template: minmax(0, 1fr) / minmax(0, 1fr);
		height: min(320px, calc(100dvh - 260px));
	}
	.frame > * {
		grid-area: 1 / 1;
		min-height: 0;
		overflow-y: auto;
	}
	.form {
		/* Hints are too faint to read on the sunken tone. */
		--ui-text-faint: var(--ui-text-muted);
		display: flex;
		flex-direction: column;
		gap: 14px;
		padding: 16px;
		border: 1px solid var(--ui-border-control);
		border-radius: var(--ui-radius-l);
		background: var(--ui-bg-sunken);
	}
	.choices {
		display: flex;
		flex-direction: column;
		gap: 6px;
		/* room for the focus ring, which the scroll box would otherwise clip */
		padding: 4px;
		margin: -4px;
	}
	/* FormulaRow's look; the chosen row keeps the hover fill and a stronger outline. */
	.choice {
		position: relative;
		display: flex;
		width: 100%;
		padding: 7px 11px;
		border: 1px solid var(--ui-bg-hover);
		border-radius: var(--ui-radius-m);
		background: transparent;
		text-align: left;
		cursor: pointer;
		transition: background-color 120ms ease;
	}
	/* The radio stays for keyboard and screen readers; the row shows its state. */
	.choice input {
		position: absolute;
		opacity: 0;
		pointer-events: none;
	}
	.choice:hover,
	.choice:has(input:checked) {
		background: var(--ui-bg-hover);
	}
	.choice:has(input:checked) {
		border-color: var(--ui-accent);
	}
	.choice:has(input:focus-visible) {
		outline: 2px solid var(--ui-focus);
		outline-offset: 2px;
	}
	.empty {
		padding: 8px 12px;
		font-size: var(--ui-font-size-m);
		font-style: italic;
		color: var(--ui-text-faint);
	}
	@media (prefers-reduced-motion: reduce) {
		.choice {
			transition: none;
		}
	}
</style>
