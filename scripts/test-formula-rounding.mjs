import assert from 'node:assert/strict';

/** Each formula's result rounds down; plain numbers and explicit ceil() are respected. */
export async function testFormulaRounding(page) {
	const canvas = page.locator('.main-pane .sheet-document');
	await canvas.waitFor({ state: 'visible' });

	const result = await page.evaluate(async () => {
		const { executeRoll, resolve } = await import('/src/lib/formula/engine.ts');
		const formulas = {
			LEVEL: '5',
			WEIGHT: '2.5',
			HALF: '{LEVEL} / 2',
			NEGATIVE: '-1 / 2',
			UP: 'ceil({LEVEL} / 2)',
			INSIDE: '{LEVEL} / 2 + {LEVEL} / 2',
			REUSED: '{HALF} + {HALF}',
			DICE: '({LEVEL} / 2)d6',
			HALF_DICE: '1d6 / 2'
		};
		const sheet = Object.fromEntries(
			Object.entries(formulas).map(([id, formula]) => [id, { id, formula }])
		);
		const shown = {};
		for (const id of Object.keys(sheet)) {
			const { value, expression } = resolve(sheet, id);
			shown[id] = value ?? expression;
		}
		const totals = Array.from({ length: 50 }, () => executeRoll(sheet, 'HALF_DICE').total);
		const dice = executeRoll(sheet, 'DICE').dice[0].rolls.length;
		return { shown, whole: totals.every(Number.isInteger), dice };
	});

	assert.deepEqual(result.shown, {
		LEVEL: 5,
		WEIGHT: 2.5,
		HALF: 2,
		NEGATIVE: -1,
		UP: 3,
		INSIDE: 5,
		REUSED: 4,
		DICE: '2d6',
		HALF_DICE: 'floor(1d6 / 2)'
	});
	assert.equal(result.whole, true, 'Rolls round down too');
	assert.equal(result.dice, 2, 'Dice counts round down');
	return 'Formula rounding: results, references, dice counts and rolls passed';
}
