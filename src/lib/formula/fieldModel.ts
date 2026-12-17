/**
 * Formula field settings and sheet rewrites that need no engine.
 * Kept free of runtime engine imports, so archives and unit tests load without WASM.
 * Engine-backed checks (validation, rollability, rolling) live in `fields.ts`.
 */
import type { Field, FormulaClick, FormulaRoll, FormulaView, RollOutcome, Sheet } from './engine';
import { validateId } from './id';

export const DEFAULT_DOT = '•';
const CLICKS: readonly FormulaClick[] = ['roll', 'nothing'];
const ROLLS: readonly FormulaRoll[] = ['as is', 'bonus'];
const VIEWS: readonly FormulaView[] = ['normal', 'dots', 'sign'];
/** Dots view never draws more than this many characters. */
const MAX_DOTS = 50;

/** Splits text into user-perceived characters (an emoji with modifiers counts as one). */
export function graphemes(text: string): string[] {
	return Array.from(new Intl.Segmenter().segment(text), (part) => part.segment);
}

/**
 * Validates one serialized field (archives, storage, the Formulas source panel) and
 * keeps only the settings that apply. Throws on anything invalid.
 */
export function parseField(key: string, value: unknown): Field {
	const invalid = () => new Error(`Invalid formula field ${key}`);
	if (validateId(key) || !value || typeof value !== 'object') throw invalid();
	const raw = value as Record<string, unknown>;
	if (typeof raw.formula !== 'string') throw invalid();
	const field: Field = { id: key, formula: raw.formula };
	if (raw.onClick !== undefined) {
		if (!CLICKS.includes(raw.onClick as FormulaClick)) throw invalid();
		if (raw.onClick === 'nothing') field.onClick = 'nothing';
	}
	if (raw.roll !== undefined) {
		if (!ROLLS.includes(raw.roll as FormulaRoll)) throw invalid();
		if (raw.roll === 'bonus') {
			if (typeof raw.baseDie !== 'string' || validateId(raw.baseDie)) throw invalid();
			field.roll = 'bonus';
			field.baseDie = raw.baseDie;
		}
	}
	if (raw.view !== undefined) {
		if (!VIEWS.includes(raw.view as FormulaView)) throw invalid();
		if (raw.view !== 'normal') field.view = raw.view as FormulaView;
	}
	if (raw.dot !== undefined) {
		if (typeof raw.dot !== 'string' || graphemes(raw.dot).length !== 1) throw invalid();
		if (field.view === 'dots') field.dot = raw.dot;
	}
	return field;
}

/** Parses a whole serialized sheet; see {@link parseField}. */
export function parseSheet(formulas: object): Sheet {
	const sheet: Sheet = {};
	for (const [key, value] of Object.entries(formulas)) sheet[key] = parseField(key, value);
	return sheet;
}

/** Kept dice first, then the flat modifier, e.g. "12 + 5". */
export function describeRoll(outcome: RollOutcome): string {
	const kept = outcome.dice.flatMap((pool) => pool.rolls.filter((_, i) => pool.kept[i]));
	const modifier = outcome.total - kept.reduce((sum, value) => sum + value, 0);
	const parts = kept.map(String);
	if (modifier > 0 || parts.length === 0) parts.push(String(modifier));
	const detail = parts.join(' + ');
	return modifier < 0 ? `${detail} − ${-modifier}` : detail;
}

/** A computed value as the formula's view shows it. */
export function formatValue(field: Field | undefined, value: number | boolean): string {
	if (typeof value !== 'number') return String(value);
	if (field?.view === 'dots') {
		const count = Math.max(0, Math.min(Math.round(value), MAX_DOTS));
		return (field.dot || DEFAULT_DOT).repeat(count);
	}
	if (field?.view === 'sign' && value >= 0) return `+${value}`;
	return String(value);
}

/**
 * What is wrong with saving a formula as `name` (a rename when `original` is set),
 * or '' when the name is free. An empty name is not a problem yet: Save stays disabled.
 */
export function nameProblem(sheet: Sheet, name: string, original: string | null): string {
	if (!name) return '';
	const invalid = validateId(name);
	if (invalid) return invalid;
	if (name !== original && Object.hasOwn(sheet, name)) {
		return `A formula named ${name} already exists.`;
	}
	return '';
}

/** Formulas whose expression references `id` as `{id}`. */
export function referencingFormulas(sheet: Sheet, id: string): string[] {
	const reference = `{${id}}`;
	return Object.keys(sheet).filter((key) => key !== id && sheet[key].formula.includes(reference));
}

/** Formulas that use `id` as their base die. */
export function baseDieUsers(sheet: Sheet, id: string): string[] {
	return Object.keys(sheet).filter((key) => sheet[key].baseDie === id);
}

/**
 * The sheet's entries, in order, after renaming `oldId`: every `{oldId}` reference and
 * base-die link points at `newId`. References are always braced and the grammar has no
 * strings or comments, so a plain replacement of `{oldId}` is exact.
 */
export function renamedEntries(sheet: Sheet, oldId: string, newId: string): [string, Field][] {
	const from = `{${oldId}}`;
	const to = `{${newId}}`;
	return Object.entries(sheet).map(([key, field]) => {
		const id = key === oldId ? newId : key;
		const next: Field = { ...field, id, formula: field.formula.split(from).join(to) };
		if (next.baseDie === oldId) next.baseDie = newId;
		return [id, next];
	});
}

/** The field without its bonus roll, as when its base die is deleted. */
export function withoutBaseDie(field: Field): Field {
	const next = { ...field };
	delete next.roll;
	delete next.baseDie;
	return next;
}
