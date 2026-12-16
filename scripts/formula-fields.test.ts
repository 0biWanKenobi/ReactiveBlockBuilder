import { expect, test } from 'bun:test';
import type { Sheet } from '../src/lib/formula/engine';
import {
	baseDieUsers,
	effectiveRoll,
	formatValue,
	nameProblem,
	parseField,
	parseSheet,
	referencingFormulas,
	renamedEntries,
	withoutBaseDie
} from '../src/lib/formula/fieldModel';

// Engine-backed checks (validation, rollability, rolling) need WASM, which bun test
// cannot load; they are covered by scripts/test-formula-dialog.mjs in the browser.

const sheet = (): Sheet => ({
	STR: { id: 'STR', formula: '16' },
	STR_MOD: { id: 'STR_MOD', formula: 'floor(({STR} - 10) / 2)' },
	PROF: { id: 'PROF', formula: '2' },
	D20: { id: 'D20', formula: '1d20' },
	ATTACK: { id: 'ATTACK', formula: '1d20 + {STR_MOD} + {PROF}' },
	SAVE: { id: 'SAVE', formula: '{STR_MOD} + {PROF}', roll: 'bonus', baseDie: 'D20' }
});

test('parseField keeps only the settings that apply', () => {
	expect(parseField('A', { formula: '1', roll: 'none', view: 'normal' })).toEqual({
		id: 'A',
		formula: '1'
	});
	expect(
		parseField('A', { formula: '1', roll: 'bonus', baseDie: 'B', view: 'dots', dot: '★' })
	).toEqual({ id: 'A', formula: '1', roll: 'bonus', baseDie: 'B', view: 'dots', dot: '★' });
	// A dot only matters for the dots view.
	expect(parseField('A', { formula: '1', dot: '★' })).toEqual({ id: 'A', formula: '1' });
	// One user-perceived character, even when it is several code points.
	expect(parseField('A', { formula: '1', view: 'dots', dot: '👍🏽' }).dot).toBe('👍🏽');
	expect(() => parseField('A', { formula: '1', roll: 'bonus' })).toThrow('Invalid formula field A');
	expect(() => parseField('A', { formula: '1', view: 'dots', dot: '**' })).toThrow();
	expect(() => parseField('A', { formula: '1', view: 'big' })).toThrow();
	expect(() => parseSheet({ 'bad id': { formula: '1' } })).toThrow('Invalid formula field');
});

test('roll defaults follow rollability; only bonus is stored', () => {
	const s = sheet();
	expect(effectiveRoll(s.STR, false)).toBe('none');
	expect(effectiveRoll(s.ATTACK, true)).toBe('as is');
	expect(effectiveRoll(s.SAVE, false)).toBe('bonus');
	expect(effectiveRoll(s.SAVE, true)).toBe('bonus');
});

test('views format values', () => {
	expect(formatValue({ id: 'A', formula: '3', view: 'sign' }, 3)).toBe('+3');
	expect(formatValue({ id: 'A', formula: '0', view: 'sign' }, 0)).toBe('+0');
	expect(formatValue({ id: 'A', formula: '-3', view: 'sign' }, -3)).toBe('-3');
	expect(formatValue({ id: 'A', formula: '3', view: 'dots' }, 3)).toBe('•••');
	expect(formatValue({ id: 'A', formula: '2', view: 'dots', dot: '★' }, 2)).toBe('★★');
	expect(formatValue({ id: 'A', formula: '-2', view: 'dots' }, -2)).toBe('');
	expect(formatValue({ id: 'A', formula: '2' }, 2)).toBe('2');
	expect(formatValue(undefined, true)).toBe('true');
});

test('references and base-die users are found by id', () => {
	const s = sheet();
	expect(referencingFormulas(s, 'STR_MOD')).toEqual(['ATTACK', 'SAVE']);
	expect(referencingFormulas(s, 'STR')).toEqual(['STR_MOD']);
	expect(baseDieUsers(s, 'D20')).toEqual(['SAVE']);
});

test('renamedEntries rewrites references and base dice, keeping order', () => {
	const renamed = Object.fromEntries(renamedEntries(sheet(), 'STR_MOD', 'STRENGTH_MOD'));
	expect(Object.keys(renamed)).toEqual(['STR', 'STRENGTH_MOD', 'PROF', 'D20', 'ATTACK', 'SAVE']);
	expect(renamed.STRENGTH_MOD.id).toBe('STRENGTH_MOD');
	expect(renamed.ATTACK.formula).toBe('1d20 + {STRENGTH_MOD} + {PROF}');
	expect(renamed.SAVE.formula).toBe('{STRENGTH_MOD} + {PROF}');
	// Only whole braced references change, never longer ids that share a prefix.
	expect(renamed.STR.formula).toBe('16');
	expect(renamed.STRENGTH_MOD.formula).toBe('floor(({STR} - 10) / 2)');

	const base = Object.fromEntries(renamedEntries(sheet(), 'D20', 'BASE'));
	expect(base.SAVE.baseDie).toBe('BASE');
	// Dice expressions are not references: "1d20" stays as typed.
	expect(base.ATTACK.formula).toBe('1d20 + {STR_MOD} + {PROF}');
});

test('withoutBaseDie reverts a bonus roll to the default', () => {
	const field = withoutBaseDie(sheet().SAVE);
	expect(field).toEqual({ id: 'SAVE', formula: '{STR_MOD} + {PROF}' });
	expect(effectiveRoll(field, false)).toBe('none');
});

test('nameProblem accepts free names and the original, rejects bad or taken ones', () => {
	const current = sheet();
	expect(nameProblem(current, '', null)).toBe('');
	expect(nameProblem(current, 'NEW_ID', null)).toBe('');
	expect(nameProblem(current, 'STR', 'STR')).toBe('');
	expect(nameProblem(current, '1ST', null)).toContain('letters, digits');
	expect(nameProblem(current, 'PROF', null)).toBe('A formula named PROF already exists.');
	expect(nameProblem(current, 'PROF', 'STR')).toBe('A formula named PROF already exists.');
});
