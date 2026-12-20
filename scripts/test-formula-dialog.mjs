export async function testFormulaDialog(page) {
	const check = (condition, message) => {
		if (!condition) throw new Error(message);
	};
	const canvas = page.locator('.main-pane .sheet-document');
	const dialog = page.getByRole('dialog');
	// Import the editor module through the URL the app loaded: after a hot update Vite
	// serves it as `editor.svelte.ts?t=…`, and a bare import would create a second sheet.
	const appSheet = `(async () => {
		const url = performance
			.getEntriesByType('resource')
			.map((entry) => entry.name)
			.find((name) => name.includes('/src/lib/editor/editor.svelte.ts'));
		return (await import(url ?? '/src/lib/editor/editor.svelte.ts')).sheet;
	})()`;
	const sheetState = () =>
		page.evaluate(async (appSheet) => JSON.parse(JSON.stringify(await eval(appSheet))), appSheet);
	const blockField = (position) =>
		canvas.evaluate(
			(element, position) => element.editor.state.doc.nodeAt(position).attrs.field,
			position
		);
	const choose = async (combobox, option) => {
		await dialog.getByRole('combobox', { name: combobox, exact: true }).click();
		await page.getByRole('option', { name: option, exact: true }).click();
	};
	const options = async (combobox) => {
		const trigger = dialog.getByRole('combobox', { name: combobox, exact: true });
		await trigger.click();
		const names = await page.getByRole('option').allInnerTexts();
		// Not Escape: inside a dialog it would also close the dialog.
		await trigger.click();
		return names.map((name) => name.replace('✓', '').trim());
	};

	const original = await canvas.evaluate((element) => element.editor.getJSON());
	const originalSheet = await sheetState();
	const storage = await page.evaluate(() => Object.fromEntries(Object.entries(localStorage)));
	try {
		// Two formula blocks: STR_MOD (renamed later) and SAVE (created below).
		await canvas.evaluate((element) =>
			element.editor.commands.setContent({
				type: 'doc',
				content: [
					{ type: 'formula', attrs: { field: 'STR_MOD', showLabel: false } },
					{ type: 'formula', attrs: { field: 'STR', showLabel: false } }
				]
			})
		);
		await page
			.locator('#block-palette-pane')
			.getByRole('button', { name: 'Formulas', exact: true })
			.click();
		const palette = page.locator('#block-palette-pane');

		// Search filters by id prefix.
		await palette.getByLabel('Search formula..', { exact: true }).fill('str');
		const shown = await palette.getByRole('button', { name: /^Edit formula / }).allInnerTexts();
		check(
			(await palette.getByRole('button', { name: /^Edit formula / }).count()) === 2,
			`Search "str" lists STR and STR_MOD, got ${shown.length}`
		);
		await palette.getByLabel('Search formula..', { exact: true }).fill('');

		// Create: the engine rejects bare references; Save checks an unchecked formula.
		await palette.getByRole('button', { name: 'New formula', exact: true }).click();
		await dialog.getByRole('textbox', { name: 'Formula id', exact: true }).fill('save');
		check(
			(await dialog.getByRole('textbox', { name: 'Formula id', exact: true }).inputValue()) ===
				'SAVE',
			'Formula ids are upper-cased while typing'
		);
		const formula = dialog.getByRole('textbox', { name: 'Formula', exact: true });
		await formula.fill('STR_MOD + 2');
		await dialog.getByRole('button', { name: 'Check and confirm formula', exact: true }).click();
		check(
			(await formula.getAttribute('aria-invalid')) === 'true',
			'The engine rejects a bare reference'
		);
		await formula.fill('{STR_MOD} + 2');
		check(
			JSON.stringify(await options('On click')) === JSON.stringify(['Roll', 'Nothing']),
			'On click offers Roll and Nothing'
		);
		check(
			(await dialog.getByRole('combobox', { name: 'Roll', exact: true }).count()) === 0,
			'A formula without dice does nothing on click by default, so Roll is hidden'
		);
		await choose('On click', 'Roll');
		check(
			JSON.stringify(await options('Roll')) === JSON.stringify(['Bonus to base die']),
			'Without dice, a formula can only roll as a bonus'
		);
		// Escape in an open dropdown closes the menu only, not the dialog around it.
		await dialog.getByRole('combobox', { name: 'Roll', exact: true }).click();
		await page.keyboard.press('Escape');
		check(
			(await page.getByRole('listbox', { name: 'Roll' }).isVisible()) === false,
			'Escape closes the dropdown menu'
		);
		check(await dialog.isVisible(), 'Escape in a dropdown keeps the dialog open');
		check(
			await dialog.getByRole('button', { name: 'Save', exact: true }).isDisabled(),
			'A bonus roll needs its base die before Save'
		);
		await choose('On click', 'Nothing');
		await dialog.getByRole('button', { name: 'Save', exact: true }).click();
		await dialog.waitFor({ state: 'detached' });
		const created = (await sheetState()).SAVE;
		check(
			created?.formula === '{STR_MOD} + 2' && !created.onClick && !created.roll,
			`Save checks and stores SAVE, got ${JSON.stringify(created)}`
		);

		// Edit: bonus to a base die, shown as dots.
		await palette.getByRole('button', { name: 'Edit formula SAVE', exact: true }).click();
		await choose('On click', 'Roll');
		await choose('Base die', 'LONGSWORD_DMG');
		await choose('View', 'Dots');
		await dialog.getByRole('textbox', { name: 'Dot', exact: true }).fill('★');
		await dialog.getByRole('button', { name: 'Save', exact: true }).click();
		await dialog.waitFor({ state: 'detached' });
		const save = (await sheetState()).SAVE;
		check(
			save.roll === 'bonus' &&
				save.baseDie === 'LONGSWORD_DMG' &&
				save.view === 'dots' &&
				save.dot === '★',
			`SAVE stores its roll and view, got ${JSON.stringify(save)}`
		);
		await canvas.evaluate((element) =>
			element.editor.commands.command(({ tr }) => {
				tr.setNodeAttribute(tr.doc.child(0).nodeSize, 'field', 'SAVE');
				return true;
			})
		);
		const saveBlock = canvas.locator('.rbb-formula').nth(1);
		check(
			(await saveBlock.locator('.rbb-formula-value').innerText()).trim() === '★★★★★★',
			'The dots view shows the value (4 + 2) as six dots'
		);

		// A formula with dice that should not roll stores onClick "nothing".
		await palette.getByRole('button', { name: 'Edit formula LONGSWORD_DMG', exact: true }).click();
		await choose('On click', 'Nothing');
		await dialog
			.getByRole('combobox', { name: 'Roll', exact: true })
			.waitFor({ state: 'detached' });
		await dialog.getByRole('button', { name: 'Save', exact: true }).click();
		await dialog.waitFor({ state: 'detached' });
		check(
			(await sheetState()).LONGSWORD_DMG.onClick === 'nothing',
			'LONGSWORD_DMG stores On click: Nothing'
		);

		// Rename: expressions, base-die links and block references follow.
		await palette.getByRole('button', { name: 'Edit formula STR_MOD', exact: true }).click();
		await dialog.getByRole('textbox', { name: 'Formula id', exact: true }).fill('STRENGTH_MOD');
		check(
			(await dialog.getByRole('status').filter({ hasText: 'Saving renames STR_MOD' }).count()) ===
				1,
			'The dialog says what a rename updates'
		);
		await dialog.getByRole('button', { name: 'Save', exact: true }).click();
		await dialog.waitFor({ state: 'detached' });
		const renamed = await sheetState();
		check(!renamed.STR_MOD && !!renamed.STRENGTH_MOD, 'STR_MOD is renamed');
		check(renamed.SAVE.formula === '{STRENGTH_MOD} + 2', 'References to it are rewritten');
		check(
			renamed.LONGSWORD_DMG.formula.includes('{STRENGTH_MOD}'),
			'LONGSWORD_DMG follows the rename'
		);
		check((await blockField(0)) === 'STRENGTH_MOD', 'The block follows the rename');

		// Right sidebar: same row, no delete.
		await canvas.evaluate((element) => element.editor.commands.setNodeSelection(0));
		const inspector = page.locator('#inspector-pane');
		check(
			(await inspector
				.getByRole('button', { name: 'Edit formula STRENGTH_MOD', exact: true })
				.count()) === 1,
			'The inspector shows the block formula row'
		);
		check(
			(await inspector.getByRole('button', { name: /^Delete formula/ }).count()) === 0,
			'The inspector row has no delete button'
		);

		// Delete arms first, then removes; SAVE loses its base die and reverts.
		const remove = palette.getByRole('button', {
			name: 'Delete formula LONGSWORD_DMG',
			exact: true
		});
		await remove.click();
		check(!!(await sheetState()).LONGSWORD_DMG, 'The first click only arms the delete');
		await palette
			.getByRole('button', { name: 'Confirm: Delete formula LONGSWORD_DMG', exact: true })
			.click();
		const after = await sheetState();
		check(!after.LONGSWORD_DMG, 'The second click deletes LONGSWORD_DMG');
		check(!after.SAVE.roll && !after.SAVE.baseDie, 'SAVE drops its base die and reverts');
		return 'Formula dialog: search, create, validate, roll/view, rename, delete passed';
	} finally {
		await page.evaluate(
			async ({ appSheet, snapshot }) => {
				const sheet = await eval(appSheet);
				for (const key of Object.keys(sheet)) delete sheet[key];
				Object.assign(sheet, snapshot);
			},
			{ appSheet, snapshot: originalSheet }
		);
		await page.evaluate((storage) => {
			for (const key of Object.keys(localStorage))
				if (!(key in storage)) localStorage.removeItem(key);
			for (const [key, value] of Object.entries(storage)) localStorage.setItem(key, value);
		}, storage);
		await canvas.evaluate(
			(element, document) =>
				element.editor
					.chain()
					.command(({ tr }) => {
						tr.setMeta('rbbCustomNodeSync', true);
						return true;
					})
					.setContent(document)
					.run(),
			original
		);
	}
}
