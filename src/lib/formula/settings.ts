/** What one sheet decides for all its formulas. Hosts store it next to the sheet. */
import type { Sheet } from './engine';

/** How each formula's result becomes whole. "none" keeps its decimals. */
export type SheetRounding = 'down' | 'up' | 'none';
export type SheetSettings = { rounding: SheetRounding };

const ROUNDINGS: readonly unknown[] = ['down', 'up', 'none'] satisfies SheetRounding[];

export const defaultSheetSettings = (): SheetSettings => ({ rounding: 'down' });

/** Checks stored settings and fills in what they lack; undefined gives the defaults. */
export function parseSheetSettings(value: unknown = {}): SheetSettings {
	if (!value || typeof value !== 'object' || Array.isArray(value)) {
		throw new Error('Sheet settings must be an object');
	}
	const settings = { ...defaultSheetSettings(), ...value };
	if (!ROUNDINGS.includes(settings.rounding)) {
		throw new Error(`Unknown rounding: ${String(settings.rounding)}`);
	}
	return { rounding: settings.rounding };
}

// Kept beside the sheet: every key of a sheet is a formula.
const settingsOf = new WeakMap<Sheet, SheetSettings>();

export function attachSheetSettings(sheet: Sheet, settings: SheetSettings): void {
	settingsOf.set(sheet, settings);
}

/** The live settings of a sheet: assign to them to change it. Reactive after `createSheet`. */
export function getSheetSettings(sheet: Sheet): SheetSettings {
	let settings = settingsOf.get(sheet);
	if (!settings) settingsOf.set(sheet, (settings = defaultSheetSettings()));
	return settings;
}
