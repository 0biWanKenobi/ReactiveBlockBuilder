/**
 * Engine-backed formula field operations: validation, rollability, base dice, rolling,
 * and sheet-wide rename/delete. Pure settings logic lives in `fieldModel.ts`.
 */
import {
	deleteField,
	executeRoll,
	inspectFormula,
	resolve,
	resolveWithDependencies,
	rollable,
	type RollOutcome,
	type Sheet
} from './engine';
import { baseDieUsers, renamedEntries, withoutBaseDie } from './fieldModel';

export * from './fieldModel';

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** Whether a sheet formula rolls dice, its own or through the formulas it references. */
function isRollable(sheet: Sheet, id: string): boolean {
	try {
		return rollable(sheet, id);
	} catch {
		return false;
	}
}

/** Like {@link isRollable}, for an expression that is not in the sheet yet. */
export function draftRollable(sheet: Sheet, source: string): boolean {
	try {
		const { dependencies, dice } = inspectFormula(source);
		return dice || dependencies.some((id) => isRollable(sheet, id));
	} catch {
		return false;
	}
}

/**
 * Checks a formula with the engine before it is saved under `id` (which may be a rename
 * of `originalId`). Returns the problem, or '' when the formula can be saved.
 */
export function formulaProblem(
	sheet: Sheet,
	source: string,
	id: string,
	originalId: string | null
): string {
	if (!source.trim()) return 'Enter a formula.';
	let dependencies: string[];
	try {
		dependencies = inspectFormula(source).dependencies;
	} catch (error) {
		return message(error);
	}
	for (const dependency of dependencies) {
		if (dependency === id || dependency === originalId) {
			return 'A formula can’t reference itself.';
		}
		if (!Object.hasOwn(sheet, dependency)) return `Unknown field: ${dependency}`;
		if (!originalId) continue;
		try {
			if (resolveWithDependencies(sheet, dependency).dependencies.includes(originalId)) {
				return `Circular reference through ${dependency}.`;
			}
		} catch (error) {
			return `${dependency}: ${message(error)}`;
		}
	}
	return '';
}

/**
 * Formulas that can be the base die of `selfId` (null while creating a formula): they
 * must roll, must not depend on it, and their own base-die chain must not lead back to it.
 */
export function baseDieCandidates(sheet: Sheet, selfId: string | null): string[] {
	return Object.keys(sheet).filter((id) => {
		if (id === selfId || !isRollable(sheet, id)) return false;
		if (!selfId) return true;
		try {
			if (resolveWithDependencies(sheet, id).dependencies.includes(selfId)) return false;
		} catch {
			return false;
		}
		const seen = new Set<string>();
		for (let link = sheet[id].baseDie; link && !seen.has(link); link = sheet[link]?.baseDie) {
			if (link === selfId) return false;
			seen.add(link);
		}
		return true;
	});
}

/**
 * Whether the formula can be rolled from the sheet: it has dice, or adds to a base die.
 * Pass `hasDice` (`Resolution.rollable`) when the formula is already resolved.
 */
export function canRoll(sheet: Sheet, id: string, hasDice?: boolean): boolean {
	const field = sheet[id];
	if (!field) return false;
	if (field.roll === 'bonus') return !!field.baseDie && Object.hasOwn(sheet, field.baseDie);
	return hasDice ?? isRollable(sheet, id);
}

/** Whether tapping a block of this formula in Play mode rolls it. */
export function rollsOnClick(sheet: Sheet, id: string, hasDice?: boolean): boolean {
	return sheet[id]?.onClick !== 'nothing' && canRoll(sheet, id, hasDice);
}

/** Rolls a formula. A bonus formula rolls its base die and adds its own value or roll. */
export function rollField(sheet: Sheet, id: string): RollOutcome {
	const field = sheet[id];
	if (field?.roll !== 'bonus') return executeRoll(sheet, id);
	const { baseDie } = field;
	if (!baseDie || !Object.hasOwn(sheet, baseDie)) throw Error(`${id} has no base die`);
	const base = executeRoll(sheet, baseDie);
	if (isRollable(sheet, id)) {
		const own = executeRoll(sheet, id);
		return { total: base.total + own.total, dice: [...base.dice, ...own.dice] };
	}
	const value = resolve(sheet, id).value;
	if (typeof value !== 'number') throw Error(`${id} must be a number to be a bonus`);
	return { total: base.total + value, dice: base.dice };
}

/**
 * Renames a formula, rewriting every `{oldId}` reference and base-die link to it.
 * Keeps the sheet's order and its reactive proxy (formula node views hold it).
 */
export function renameField(sheet: Sheet, oldId: string, newId: string): void {
	if (oldId === newId) return;
	const entries = renamedEntries(sheet, oldId, newId);
	deleteField(sheet, oldId);
	for (const key of Object.keys(sheet)) delete sheet[key];
	for (const [id, field] of entries) sheet[id] = field;
}

/**
 * Deletes a formula. Formulas that used it as base die drop the link, so they roll their
 * own dice, or no longer roll when they have none.
 */
export function removeField(sheet: Sheet, id: string): void {
	for (const key of baseDieUsers(sheet, id)) sheet[key] = withoutBaseDie(sheet[key]);
	deleteField(sheet, id);
}
