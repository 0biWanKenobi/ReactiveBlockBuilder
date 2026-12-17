import type { Field, FormulaClick, FormulaRoll } from '#lib/formula/engine';

/**
 * The dialog's draft of what tapping a block does and how it rolls. Formulas with dice
 * roll "as is" or as a bonus; the others only as a bonus, so they need a base die.
 */
export class RollDraft {
	/** null until the user picks: then a block rolls whenever its formula can. */
	clickChoice = $state<FormulaClick | null>(null);
	roll = $state<FormulaRoll>('as is');
	baseDie = $state('');

	#rollable: () => boolean;
	#candidates: () => string[];

	/** Whether the draft formula rolls dice, its own or through references. */
	rollable = $derived.by(() => this.#rollable());
	/** Formulas that can be this one's base die. */
	candidates = $derived.by(() => this.#candidates());
	shownRoll = $derived<FormulaRoll>(this.rollable ? this.roll : 'bonus');
	onClick = $derived<FormulaClick>(
		this.clickChoice ?? (this.rollable || this.roll === 'bonus' ? 'roll' : 'nothing')
	);
	bonus = $derived(this.onClick === 'roll' && this.shownRoll === 'bonus');
	baseDieValid = $derived(!this.bonus || this.candidates.includes(this.baseDie));

	constructor(start: Field, rollable: () => boolean, candidates: () => string[]) {
		this.#rollable = rollable;
		this.#candidates = candidates;
		this.clickChoice = start.onClick ?? null;
		this.roll = start.roll ?? 'as is';
		this.baseDie = start.baseDie ?? '';
	}

	/** Writes the settings that apply onto a field being saved. */
	applyTo(field: Field) {
		if (this.onClick === 'nothing' && this.rollable) field.onClick = 'nothing';
		if (this.bonus) {
			field.roll = 'bonus';
			field.baseDie = this.baseDie;
		}
	}
}
