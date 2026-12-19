<script lang="ts">
	import { untrack } from 'svelte';
	import Dialog from '#lib/components/Dialog.svelte';
	import { getEditor, sheet } from '#lib/editor/editor.svelte';
	import { renameFieldRefs } from '#lib/editor/fieldRefs';
	import type { Field, FormulaView } from '#lib/formula/engine';
	import {
		DEFAULT_DOT,
		baseDieCandidates,
		draftRollable,
		formulaProblem,
		renameField
	} from '#lib/formula/fields';
	import NameInput from './shared/nameInput.svelte';
	import { RollDraft } from './shared/rollDraft.svelte';
	import RollSettings from './shared/rollSettings.svelte';
	import type { FormulaStatus } from './types';
	import ValueInput from './shared/valueInput.svelte';
	import ViewSettings from './shared/viewSettings.svelte';

	type FormulaDialogProps = {
		open: boolean;
		/** The formula to edit, or null to create one. */
		formulaId: string | null;
	};

	/* Mounted for each opening (the owner renders it only while open), so the draft
	   starts from the sheet as it is at that moment. */
	let { open = $bindable(), formulaId }: FormulaDialogProps = $props();

	const id = $props.id();
	const editor = getEditor();
	const original = untrack(() => formulaId);
	const start: Field = untrack(() =>
		original && sheet[original] ? { ...sheet[original] } : { id: '', formula: '' }
	);

	let name = $state(start.id);
	let nameError = $state('');
	let formula = $state(start.formula);
	/** "confirmed": the engine accepted this text; formulas are only saved once confirmed. */
	let status = $state<FormulaStatus>(start.formula ? 'confirmed' : 'dirty');
	let problem = $state('');
	const rollDraft = new RollDraft(
		start,
		() => draftRollable(sheet, formula),
		() => baseDieCandidates(sheet, original)
	);
	let view = $state<FormulaView>(start.view ?? 'normal');
	let dot = $state(start.dot ?? DEFAULT_DOT);

	function check(): boolean {
		problem = formulaProblem(sheet, formula, name, original);
		status = problem ? 'error' : 'confirmed';
		return !problem;
	}

	function save() {
		if (!name || nameError || !rollDraft.baseDieValid) return;
		if (status !== 'confirmed' && !check()) return;
		const field: Field = { id: name, formula: formula.trim() };
		rollDraft.applyTo(field);
		if (view !== 'normal') field.view = view;
		if (view === 'dots') field.dot = dot || DEFAULT_DOT;
		if (original && name !== original) {
			renameField(sheet, original, name);
			renameFieldRefs(editor, original, name);
		}
		sheet[name] = field;
		open = false;
	}
</script>

<Dialog bind:open variant="ui" labelledBy={`${id}-title`} actions={buttons}>
	{#snippet header()}
		<h2 id={`${id}-title`}>{name || (original ? original : 'New formula')}</h2>
	{/snippet}

	<div class="editor">
		<div class="field">
			<NameInput doc={editor.state.doc} {sheet} {original} bind:name bind:nameError />
		</div>

		<div class="field">
			<ValueInput bind:formula bind:status {problem} {check} />
		</div>

		<RollSettings draft={rollDraft} {sheet} />
		<ViewSettings bind:view bind:dot />
	</div>
</Dialog>

{#snippet buttons()}
	<button type="button" onclick={() => (open = false)}>Cancel</button>
	<button
		class="primary"
		type="button"
		disabled={!name || !!nameError || !rollDraft.baseDieValid}
		onclick={save}
	>
		Save
	</button>
{/snippet}

<style>
	h2 {
		margin: 0;
		font:
			700 1.05rem ui-monospace,
			'Cascadia Code',
			Consolas,
			monospace;
	}
	/* A steady height, so sections sliding in do not make the dialog jump;
	   the body scrolls only when the viewport is too short for it. */
	.editor {
		display: flex;
		flex-direction: column;
		gap: 14px;
		min-height: min(22rem, calc(100dvh - 240px));
	}
	.field {
		display: flex;
		flex-direction: column;
		gap: 6px;
	}
</style>
