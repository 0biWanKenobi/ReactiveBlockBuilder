<script lang="ts">
	import { untrack } from 'svelte';
	import { prefersReducedMotion } from 'svelte/motion';
	import { slide } from 'svelte/transition';
	import Dialog from '#lib/components/Dialog.svelte';
	import Dropdown from '#lib/components/Dropdown.svelte';
	import { getEditor, sheet } from '#lib/editor/editor.svelte';
	import { renameFieldRefs } from '#lib/editor/fieldRefs';
	import type { Field, FormulaRoll, FormulaView } from '#lib/formula/engine';
	import {
		DEFAULT_DOT,
		baseDieCandidates,
		draftRollable,
		effectiveRoll,
		formulaProblem,
		graphemes,
		isRollable,
		renameField
	} from '#lib/formula/fields';
	import NameInput from './nameInput.svelte';
	import type { FormulaStatus } from './types';
	import ValueInput from './valueInput.svelte';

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
	let formula = $state(start.formula);
	/** "confirmed": the engine accepted this text; formulas are only saved once confirmed. */
	let status = $state<FormulaStatus>(start.formula ? 'confirmed' : 'dirty');
	let problem = $state('');
	let roll = $state<FormulaRoll>(
		effectiveRoll(start, !!original && untrack(() => isRollable(sheet, original)))
	);
	let baseDie = $state(start.baseDie ?? '');
	let view = $state<FormulaView>(start.view ?? 'normal');
	let dot = $state(start.dot ?? DEFAULT_DOT);

	const duration = $derived(prefersReducedMotion.current ? 0 : 200);

	let nameError = $state('');

	/** Formulas with dice roll "as is" or as a bonus; the others as a bonus or not at all. */
	const rollable = $derived(draftRollable(sheet, formula));
	const shownRoll = $derived(roll === 'bonus' ? 'bonus' : rollable ? 'as is' : 'none');
	const rollOptions = $derived(
		rollable
			? ([
					{ label: 'As Is', value: 'as is' },
					{ label: 'Bonus to base die', value: 'bonus' }
				] as const)
			: ([
					{ label: 'Bonus to base die', value: 'bonus' },
					{ label: 'None', value: 'none' }
				] as const)
	);

	const candidates = $derived(baseDieCandidates(sheet, original));
	const baseDieOptions = $derived([
		{ label: 'Choose a rollable formula…', value: '' },
		...candidates.map((candidate) => ({ label: candidate, value: candidate }))
	]);
	const baseDieValid = $derived(roll !== 'bonus' || candidates.includes(baseDie));

	const viewOptions = [
		{ label: 'Normal', value: 'normal' },
		{ label: 'Dots', value: 'dots' },
		{ label: 'Value with sign', value: 'sign' }
	] as const satisfies readonly { label: string; value: FormulaView }[];

	function check(): boolean {
		problem = formulaProblem(sheet, formula, name, original);
		status = problem ? 'error' : 'confirmed';
		return !problem;
	}

	function save() {
		if (!name || nameError || !baseDieValid) return;
		if (status !== 'confirmed' && !check()) return;
		const field: Field = { id: name, formula: formula.trim() };
		if (roll === 'bonus') {
			field.roll = 'bonus';
			field.baseDie = baseDie;
		}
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

		<div class="row">
			<span class="label">Roll</span>
			<Dropdown
				label="Roll"
				fullWidth
				options={rollOptions}
				bind:value={() => shownRoll, (value) => (roll = value)}
			/>
		</div>

		{#if roll === 'bonus'}
			<div class="row" transition:slide={{ duration }}>
				<span class="label">Base die</span>
				<Dropdown
					label="Base die"
					fullWidth
					options={baseDieOptions}
					disabled={candidates.length === 0}
					bind:value={baseDie}
				/>
				<p class={['message', 'hint', { error: candidates.length === 0 }]}>
					{#if candidates.length === 0}
						No rollable formula can be a base die here yet.
					{:else if !baseDieValid}
						Pick the formula whose roll this value is added to.
					{:else}
						Rolls {baseDie} ({sheet[baseDie]?.formula}) + this value.
					{/if}
				</p>
			</div>
		{/if}

		<div class="row">
			<span class="label">View</span>
			<Dropdown label="View" fullWidth options={viewOptions} bind:value={view} />
		</div>

		{#if view === 'dots'}
			<div class="row" transition:slide={{ duration }}>
				<label class="label" for={`${id}-dot`}>Dot</label>
				<input
					id={`${id}-dot`}
					class="dot"
					placeholder={DEFAULT_DOT}
					bind:value={() => dot, (value) => (dot = graphemes(value).at(-1) ?? '')}
				/>
				<p class="message hint">
					One character. Preview: {(dot || DEFAULT_DOT).repeat(3)}
				</p>
			</div>
		{/if}
	</div>
</Dialog>

{#snippet buttons()}
	<button type="button" onclick={() => (open = false)}>Cancel</button>
	<button
		class="primary"
		type="button"
		disabled={!name || !!nameError || !baseDieValid}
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

	.row {
		display: grid;
		grid-template-columns: 64px minmax(0, 1fr);
		align-items: center;
		gap: 6px 10px;
	}
	.label {
		font-size: 0.75rem;
		font-weight: 700;
		color: var(--ui-text-muted);
	}
	.dot {
		box-sizing: border-box;
		min-width: 0;
		width: 64px;
		font-size: 1rem;
		text-align: center;
	}

	.message {
		margin: 0;
		font-size: 0.75rem;
		color: var(--ui-text-faint);
	}
	.message.error {
		color: var(--ui-danger);
	}
	.hint {
		grid-column: 2;
	}
</style>
