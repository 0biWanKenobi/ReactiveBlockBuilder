import { CompiledFormula, FormulaContext, Rounding } from '@0biwankenobi/dice-wasm';
import { getSheetSettings, type SheetRounding } from './settings';

/** How a formula is rolled: its own dice ("as is") or added to another formula's roll. */
export type FormulaRoll = 'as is' | 'bonus';
/** What tapping a formula block does in Play mode. */
export type FormulaClick = 'roll' | 'nothing';
/** How a formula's value is shown: as is, as repeated dots, or with an explicit sign. */
export type FormulaView = 'normal' | 'dots' | 'sign';

export type Field = {
	id: string;
	formula: string;
	/** Only "nothing" is stored: by default a block rolls when its formula can be rolled. */
	onClick?: 'nothing';
	/** Only "bonus" is stored; otherwise the formula rolls its own dice. */
	roll?: FormulaRoll;
	/** With roll "bonus": the id of the rollable formula this value is added to. */
	baseDie?: string;
	view?: FormulaView;
	/** With view "dots": the single character repeated; defaults to •. */
	dot?: string;
};
export type Sheet = Record<string, Field>;
type DiceResult = { rolls: number[]; kept: boolean[]; total: number };
export type Resolution =
	| {
			expression?: null;
			value: number | boolean;
			rollable: false;
	  }
	| {
			expression: string;
			value?: null;
			rollable: true;
	  };

export type ResolutionExt =
	| { expression: string; value: number | boolean; rollable: false; dependencies: string[] }
	| { expression: string; value: null; rollable: true; dependencies: string[] };

export type RollOutcome = { total: number; dice: DiceResult[] };

type WasmOutcome = { value: number | boolean; dice: DiceResult[] };
type CachedFormula = { compiled: CompiledFormula; dependencies: string[] };
type SheetContext = {
	wasm: FormulaContext;
	sources: Map<string, string>;
	rounding: SheetRounding;
};
const cache = new Map<string, CachedFormula>();
const contexts = new WeakMap<Sheet, SheetContext>();
const CACHE_LIMIT = 512;
const MAX_FORMULA = 1024;
const MAX_DEPTH = 128;
const MAX_VISITS = 100_000;
const wasmRounding = { down: Rounding.Down, up: Rounding.Up, none: undefined };

function compile(source: string): CachedFormula {
	const previous = cache.get(source);
	if (previous) return previous;
	if (source.length > MAX_FORMULA) throw Error('Formula exceeds 1024 characters');
	const compiled = new CompiledFormula(source);
	const entry = { compiled, dependencies: compiled.dependencies() as string[] };
	if (cache.size >= CACHE_LIMIT) {
		for (const old of cache.values()) old.compiled.free();
		cache.clear();
	}
	cache.set(source, entry);
	return entry;
}

export { validateId } from './id';

/**
 * Parses a formula without adding it to a sheet. Throws the engine's syntax error.
 * `dice` covers only this formula's own dice, not those of the formulas it references.
 */
export function inspectFormula(source: string): { dependencies: string[]; dice: boolean } {
	const entry = compile(source);
	return { dependencies: entry.dependencies, dice: entry.compiled.rollable() };
}

function synchronize(sheet: Sheet, id: string): FormulaContext {
	let context = contexts.get(sheet);
	if (!context) {
		context = { wasm: new FormulaContext(), sources: new Map(), rounding: 'none' };
		contexts.set(sheet, context);
	}
	const { wasm, sources } = context;
	// Read here, like the sources below, so a caller's $derived follows the setting.
	const { rounding } = getSheetSettings(sheet);
	if (context.rounding !== rounding) {
		wasm.set_rounding(wasmRounding[rounding]);
		context.rounding = rounding;
	}

	const visited = new Set<string>();
	let visits = 0;
	function visit(name: string, depth: number) {
		if (++visits > MAX_VISITS || depth >= MAX_DEPTH) {
			throw Error('Reference graph is too complex');
		}
		if (visited.has(name)) return;
		visited.add(name);
		if (!Object.hasOwn(sheet, name)) {
			wasm.remove(name);
			sources.delete(name);
			throw Error('Unknown field: ' + name);
		}
		// Read every reachable source here, inside the caller's $derived, so Svelte
		// tracks edits even when Rust already owns the compiled expression tree.
		const source = sheet[name].formula;
		const entry = compile(source);
		if (sources.get(name) !== source) {
			wasm.set(name, entry.compiled);
			sources.set(name, source);
		}
		for (const reference of entry.dependencies) visit(reference, depth + 1);
	}
	visit(id, 0);
	return wasm;
}

/** @public */
export function deleteField(sheet: Sheet, id: string) {
	const context = contexts.get(sheet);
	context?.wasm.remove(id);
	context?.sources.delete(id);
	delete sheet[id];
}
/** @public */
export function releaseSheet(sheet: Sheet) {
	contexts.get(sheet)?.wasm.free();
	contexts.delete(sheet);
}

/**
 * Avoids transferring dependencies and deterministic previews.
 * The full resolve() API remains available for dependency inspection.
 */
export function resolve(sheet: Sheet, id: string): Resolution {
	const result = synchronize(sheet, id).resolve_compact(id) as Resolution;
	result.value ??= null;
	return result;
}

/**
 * Whether the formula has dice, its own or through the formulas it references. Cheaper than
 * {@link resolve}, which already includes it. Throws on unknown or circular references.
 */
export function rollable(sheet: Sheet, id: string): boolean {
	return synchronize(sheet, id).rollable(id);
}

/**
 * Includes the formulas referenced by the one we look up, including indirect dependencies.
 */
export function resolveWithDependencies(sheet: Sheet, id: string): ResolutionExt {
	const result = synchronize(sheet, id).resolve(id) as ResolutionExt;
	result.value ??= null;
	return result;
}

export function executeRoll(sheet: Sheet, id: string): RollOutcome {
	const output = synchronize(sheet, id).roll(id) as WasmOutcome;
	if (typeof output.value !== 'number') {
		throw Error('Roll expressions must produce a numeric result');
	}
	return { total: output.value, dice: output.dice };
}
