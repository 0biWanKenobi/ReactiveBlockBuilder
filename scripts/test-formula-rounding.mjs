import assert from 'node:assert/strict';

/** By default each formula's result rounds down; plain numbers and ceil() are respected. */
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

/** The sheet's setting rounds its formulas, on screen at once and after a reload. */
export async function testRoundingSetting(page) {
	const errors = [];
	page.on('pageerror', (error) => errors.push(error.message));
	const canvas = page.locator('.main-pane .sheet-document');
	const open = () => page.getByRole('button', { name: 'Sheet settings' }).click();
	const rounding = page.getByRole('combobox', { name: 'Round results', exact: true });
	const choose = async (name) => {
		await rounding.click();
		await page.getByRole('option', { name }).click();
	};
	const value = canvas.locator('.rbb-formula-value').first();
	const shows = (text) => value.getByText(text, { exact: true }).waitFor();

	await canvas.waitFor({ state: 'visible' });
	await page.evaluate(() => {
		window.sheet.T_HALF = { id: 'T_HALF', formula: '5 / 2' };
	});
	await canvas.evaluate((element) =>
		element.editor
			.chain()
			.setMeta('rbbCustomNodeSync', true)
			.setContent({
				type: 'doc',
				content: [{ type: 'formula', attrs: { field: 'T_HALF', showLabel: false } }]
			})
			.run()
	);
	await shows('2');

	await open();
	const dialog = page.getByRole('dialog', { name: 'Sheet settings' });
	assert.equal((await rounding.innerText()).trim(), 'Down', 'The sample is a D&D sheet');
	await choose('Keep decimals');
	await shows('2.5');
	await choose('Up');
	await shows('3');
	await dialog.getByRole('button', { name: 'Done' }).click();
	await dialog.waitFor({ state: 'detached' });

	await page.locator('.topbar').getByRole('button', { name: '💾' }).click();
	await page.getByText('Workspace saved').waitFor();
	await page.reload({ waitUntil: 'networkidle' });
	await shows('3');

	// In a host's own container, as in an Obsidian modal.
	await page.goto('/?dialogs=hosted', { waitUntil: 'networkidle' });
	await shows('3');
	await open();
	const host = page.locator('.test-dialog-host');
	assert.equal((await host.getByRole('combobox').innerText()).trim(), 'Up');
	await choose('Down');
	await shows('2');
	await host.getByRole('button', { name: 'Dismiss' }).click();
	await host.waitFor({ state: 'detached' });

	assert.deepEqual(errors, []);
	return 'Rounding setting: live changes, saving and hosted dialog passed';
}
