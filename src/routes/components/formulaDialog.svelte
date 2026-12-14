<script lang="ts">
	import { untrack } from 'svelte';
	import { prefersReducedMotion } from 'svelte/motion';
	import { slide } from 'svelte/transition';
	import Dialog from '#lib/components/Dialog.svelte';
	import Dropdown from '#lib/components/Dropdown.svelte';
	import { getEditor, sheet } from '#lib/editor/editor.svelte';
	import { countFieldRefs, renameFieldRefs } from '#lib/editor/fieldRefs';
	import type { Field, FormulaRoll, FormulaView } from '#lib/formula/engine';
	import {
		DEFAULT_DOT,
		baseDieCandidates,
		baseDieUsers,
		draftRollable,
		effectiveRoll,
		formulaProblem,
		graphemes,
		isRollable,
		referencingFormulas,
		renameField
	} from '#lib/formula/fields';
	import { validateId } from '#lib/formula/id';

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
	let status = $state<'confirmed' | 'dirty' | 'error'>(start.formula ? 'confirmed' : 'dirty');
	let problem = $state('');
	let roll = $state<FormulaRoll>(
		effectiveRoll(start, !!original && untrack(() => isRollable(sheet, original)))
	);
	let baseDie = $state(start.baseDie ?? '');
	let view = $state<FormulaView>(start.view ?? 'normal');
	let dot = $state(start.dot ?? DEFAULT_DOT);

	const duration = $derived(prefersReducedMotion.current ? 0 : 200);

	const nameError = $derived.by(() => {
		if (!name) return '';
		if (validateId(name)) return validateId(name);
		if (name !== original && Object.hasOwn(sheet, name)) {
			return `A formula named ${name} already exists.`;
		}
		return '';
	});

	/** What a rename would also update, so the user sees it before saving. */
	const renameNote = $derived.by(() => {
		if (!original || !name || name === original || nameError) return '';
		const plural = (count: number, one: string, many: string) =>
			`${count} ${count === 1 ? one : many}`;
		const touched = [
			[referencingFormulas(sheet, original).length, 'formula', 'formulas'],
			[countFieldRefs(editor.state.doc, original), 'block reference', 'block references'],
			[baseDieUsers(sheet, original).length, 'base-die link', 'base-die links']
		] as const;
		const parts = touched
			.filter(([count]) => count > 0)
			.map(([count, one, many]) => plural(count, one, many));
		return parts.length
			? `Saving renames ${original} → ${name} and updates ${parts.join(', ')}.`
			: `Saving renames ${original} → ${name}. Nothing else uses it.`;
	});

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

	const formulaMessage = $derived(
		status === 'error'
			? problem
			: status === 'confirmed'
				? 'Formula confirmed.'
				: 'Not checked yet. Press ✔ to check it now; Save also checks it first.'
	);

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
			<input
				aria-label="Formula id"
				placeholder="FORMULA_NAME.."
				spellcheck="false"
				class="mono"
				aria-invalid={!!nameError}
				bind:value={() => name, (value) => (name = value.toUpperCase().replace(/\s+/g, '_'))}
			/>
			{#if nameError}
				<p class="message error" role="status">{nameError}</p>
			{:else if renameNote}
				<p class="message" role="status">{renameNote}</p>
			{/if}
		</div>

		<div class="field">
			<div class={['formula', status]}>
				<input
					aria-label="Formula"
					placeholder="FORMULA.."
					spellcheck="false"
					class="mono"
					aria-invalid={status === 'error'}
					aria-describedby={`${id}-formula-message`}
					bind:value={
						() => formula,
						(value) => {
							formula = value;
							status = 'dirty';
						}
					}
				/>
				<button
					type="button"
					class="confirm"
					aria-label="Check and confirm formula"
					title="Check and confirm formula"
					onclick={check}
				>
					<svg
						aria-hidden="true"
						width="16"
						height="16"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2.4"
						stroke-linecap="round"
						stroke-linejoin="round"
					>
						<path d="M5 12.5l4.5 4.5L19 7.5" />
					</svg>
				</button>
			</div>
			<p id={`${id}-formula-message`} class={['message', status]} role="status">
				{formulaMessage}
			</p>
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
	input {
		box-sizing: border-box;
		width: 100%;
		min-width: 0;
	}
	.mono {
		font:
			0.8rem ui-monospace,
			'Cascadia Code',
			Consolas,
			monospace;
	}
	input[aria-invalid='true'] {
		border-color: var(--ui-danger-border);
	}
	/* The formula and its ✔ read as one control; the ring wraps both. */
	.formula {
		display: flex;
		overflow: hidden;
		border: 1px solid var(--ui-border-control);
		border-radius: var(--ui-radius-m);
		background: var(--ui-bg-panel);
	}
	.formula:focus-within {
		outline: 2px solid var(--ui-focus);
		outline-offset: 2px;
	}
	.formula.dirty {
		border-color: var(--ui-highlight);
	}
	.formula.error {
		border-color: var(--ui-danger);
	}
	.formula input {
		flex: 1;
		border: 0;
		border-radius: 0;
		background: transparent;
	}
	.formula input:focus-visible,
	.formula .confirm:focus-visible {
		outline: none;
	}
	.confirm {
		display: grid;
		place-items: center;
		flex: none;
		width: 40px;
		padding: 0;
		border: 0;
		border-left: 1px solid var(--ui-border-control);
		border-radius: 0;
		color: var(--ui-text);
	}
	.dirty .confirm {
		background: var(--ui-accent);
	}
	.confirmed .confirm {
		color: var(--ui-text-accent);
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
		width: 64px;
		font-size: 1rem;
		text-align: center;
	}
	.message {
		margin: 0;
		font-size: 0.75rem;
		color: var(--ui-text-faint);
	}
	.message.confirmed {
		color: var(--ui-text-accent);
	}
	.message.error {
		color: var(--ui-danger);
	}
	.hint {
		grid-column: 2;
	}
</style>
