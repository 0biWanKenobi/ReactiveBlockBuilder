import assert from 'node:assert/strict';

export async function testClickToRoll(page) {
	const errors = [];
	page.on('pageerror', (error) => errors.push(error.message));
	await page.goto('/', { waitUntil: 'networkidle' });

	const canvas = page.locator('.main-pane .sheet-document');
	const editorMode = page.getByRole('group', { name: 'Editor mode', exact: true });
	// Import the editor module through the URL the app loaded (see test-formula-dialog.mjs).
	const appSheet = `(async () => {
		const url = performance
			.getEntriesByType('resource')
			.map((entry) => entry.name)
			.find((name) => name.includes('/src/lib/editor/editor.svelte.ts'));
		return (await import(url ?? '/src/lib/editor/editor.svelte.ts')).sheet;
	})()`;
	const setField = (id, patch) =>
		page.evaluate(
			async ({ appSheet, id, patch }) => {
				const sheet = await eval(appSheet);
				sheet[id] = { ...sheet[id], ...patch };
				for (const key of Object.keys(patch)) if (patch[key] === null) delete sheet[id][key];
			},
			{ appSheet, id, patch }
		);
	const play = async (on) => {
		await editorMode.getByRole('button', { name: on ? 'Play' : 'Design' }).click();
		await page.waitForTimeout(650);
	};

	await canvas.waitFor({ state: 'visible' });
	const original = await canvas.evaluate((element) => element.editor.getJSON());
	const removeField = (id) =>
		page.evaluate(
			async ({ appSheet, id }) => {
				delete (await eval(appSheet))[id];
			},
			{ appSheet, id }
		);
	try {
		// A second rollable formula, outside the element, for the picker's other group.
		await setField('PERCEPTION', { id: 'PERCEPTION', formula: '1d20 + 1' });
		await canvas.evaluate((element) =>
			element.editor.commands.setContent({
				type: 'doc',
				content: [
					{ type: 'formula', attrs: { field: 'LONGSWORD_DMG', label: 'Damage', showLabel: true } },
					{ type: 'formula', attrs: { field: 'STR', showLabel: false } },
					{
						type: 'element',
						attrs: {
							properties: [{ label: 'Damage', field: 'LONGSWORD_DMG' }],
							notes: [{ title: 'Versatile', content: 'Two hands.' }],
							clickAction: 'roll',
							rollField: 'LONGSWORD_DMG'
						}
					},
					{
						type: 'element',
						attrs: {
							properties: [],
							notes: [{ title: 'Second Wind', content: 'Heal.' }],
							clickAction: 'notes'
						}
					},
					{
						type: 'element',
						attrs: { properties: [], notes: [], clickAction: 'nothing' },
						content: [
							{
								type: 'formula',
								attrs: { field: 'LONGSWORD_DMG', label: 'Inner', showLabel: true }
							}
						]
					}
				]
			})
		);
		const damage = canvas.locator('[data-sheet-block="formula"]').nth(0);
		const strength = canvas.locator('[data-sheet-block="formula"]').nth(1);
		const rollButton = damage.getByRole('button', { name: /^Roll Damage:/ });

		// Inspector: On click and the formula picker, own properties listed first.
		const elementPos = await canvas.evaluate((element) => {
			const doc = element.editor.state.doc;
			return doc.child(0).nodeSize + doc.child(1).nodeSize;
		});
		await canvas.evaluate(
			(element, pos) => element.editor.commands.setNodeSelection(pos),
			elementPos
		);
		const inspector = page.locator('#inspector-pane');
		assert.equal(
			(await inspector.getByRole('combobox', { name: 'On click', exact: true }).innerText()).trim(),
			'Roll formula'
		);
		const picker = inspector.getByRole('combobox', { name: 'Formula to roll', exact: true });
		assert.equal(await picker.inputValue(), 'LONGSWORD_DMG');
		await picker.click();
		const groups = await inspector
			.getByRole('group')
			.evaluateAll((nodes) => nodes.map((node) => node.getAttribute('aria-label')));
		assert.deepEqual(groups, ['In this element', 'Other formulas']);
		await picker.fill('longsword_d');
		assert.deepEqual(
			await inspector
				.getByRole('option')
				.evaluateAll((nodes) => nodes.map((node) => node.id.split('-').at(-1))),
			['LONGSWORD_DMG']
		);
		await page.keyboard.press('Enter');
		assert.equal(
			await canvas.evaluate(
				(element, pos) => element.editor.state.doc.nodeAt(pos).attrs.rollField,
				elementPos
			),
			'LONGSWORD_DMG'
		);
		await page.keyboard.press('Escape');

		// An empty element still shows its drop hint.
		assert.equal(await canvas.locator('.rbb-element-placeholder').first().isVisible(), true);

		// Design mode: the value is not a control, so clicks select the block.
		assert.equal(await canvas.locator('.rbb-formula-roll').count(), 0, 'No roll control in Design');

		await play(true);
		assert.equal(await rollButton.count(), 1, 'A formula with dice rolls when tapped');
		assert.equal(await strength.locator('.rbb-formula-roll').count(), 0, 'STR has nothing to roll');
		assert.equal(await page.locator('.rbb-roll-tip').first().getAttribute('aria-hidden'), 'true');

		// Tap rolls at once; the popover keeps the latest roll and four earlier ones.
		await rollButton.click();
		const popover = page.getByRole('dialog', { name: 'Roll result for Damage' });
		await popover.waitFor({ state: 'visible' });
		assert.equal(await popover.locator('.rbb-roll-total').count(), 1);
		for (let i = 0; i < 6; i++) {
			await popover.getByRole('button', { name: 'Roll again', exact: true }).click();
		}
		await page.waitForTimeout(400); // let dropped rows finish leaving
		assert.equal(
			await popover.locator('.rbb-roll-row').count(),
			4,
			'Earlier rolls are capped at 4'
		);
		const before = await popover.boundingBox();
		await popover.getByRole('button', { name: 'Roll again', exact: true }).click();
		await page.waitForTimeout(400);
		const after = await popover.boundingBox();
		assert(Math.abs(after.height - before.height) < 1, 'A full history keeps its height');
		await page.keyboard.press('Escape');
		await popover.waitFor({ state: 'detached' });

		// A press outside closes it too.
		await rollButton.click();
		await popover.waitFor({ state: 'visible' });
		await strength.click();
		await popover.waitFor({ state: 'detached' });

		// Elements: roll with a Details way out, or open the details on the chosen tab.
		const elements = canvas.locator('.rbb-element-block');
		await elements.nth(0).click();
		const elementRoll = page.getByRole('dialog', { name: 'Roll result for LONGSWORD_DMG' });
		await elementRoll.waitFor({ state: 'visible' });
		await elementRoll.getByRole('button', { name: 'Details', exact: true }).click();
		const details = page.locator('dialog.rbb-dialog');
		await details.waitFor({ state: 'visible' });
		assert.equal(await details.getByRole('radio', { name: 'Properties' }).isChecked(), true);
		await details.locator('.rbb-dialog-button').click();
		await details.waitFor({ state: 'detached' });

		await elements.nth(1).click();
		await details.waitFor({ state: 'visible' });
		assert.equal(await details.getByRole('radio', { name: 'Notes' }).isChecked(), true);
		await details.locator('.rbb-dialog-button').click();
		await details.waitFor({ state: 'detached' });

		// Do nothing: a plain block, while the formulas inside it still roll on their own.
		const plain = elements.nth(2);
		assert.equal(await plain.getAttribute('role'), null, 'A "do nothing" element is no button');
		await plain.click({ position: { x: 4, y: 4 } });
		await page.waitForTimeout(200);
		assert.equal(await page.locator('dialog[open]').count(), 0, 'Tapping it opens nothing');
		await plain.getByRole('button', { name: /^Roll Inner:/ }).click();
		const innerRoll = page.getByRole('dialog', { name: 'Roll result for Inner' });
		await innerRoll.waitFor({ state: 'visible' });
		await page.keyboard.press('Escape');
		await innerRoll.waitFor({ state: 'detached' });

		// Play-mode context menu: every element offers its details; empty tabs are disabled.
		const menu = page.getByRole('menu', { name: 'Block actions' });
		const menuItems = () =>
			menu
				.getByRole('menuitem')
				.evaluateAll((items) => items.map((item) => `${item.textContent}:${item.disabled}`));
		await plain.click({ button: 'right', position: { x: 4, y: 4 } });
		await menu.waitFor({ state: 'visible' });
		assert.deepEqual(await menuItems(), ['Show properties:true', 'Show notes:true']);
		await page.keyboard.press('Escape');
		await menu.waitFor({ state: 'hidden' });
		await elements.nth(1).click({ button: 'right', position: { x: 4, y: 4 } });
		await menu.waitFor({ state: 'visible' });
		assert.deepEqual(await menuItems(), ['Show properties:true', 'Show notes:false']);
		await menu.getByRole('menuitem', { name: 'Show notes' }).click();
		await details.waitFor({ state: 'visible' });
		assert.equal(await details.getByRole('radio', { name: 'Notes' }).isChecked(), true);
		await details.locator('.rbb-dialog-button').click();
		await details.waitFor({ state: 'detached' });

		// On click: Nothing turns the value back into plain text.
		await setField('LONGSWORD_DMG', { onClick: 'nothing' });
		await rollButton.waitFor({ state: 'detached' });
		assert.equal(await damage.locator('.rbb-formula-value').count(), 1);

		assert.deepEqual(errors, []);
		return 'Click to roll: formula and element taps, history, closing, details tabs passed';
	} finally {
		// Close whatever a failed step left open before switching back to Design.
		for (let i = 0; i < 3 && (await page.locator('dialog[open]').count()) > 0; i++) {
			await page.keyboard.press('Escape');
		}
		await setField('LONGSWORD_DMG', { onClick: null });
		await removeField('PERCEPTION');
		if ((await editorMode.getByRole('button', { name: 'Design' }).count()) > 0) await play(false);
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
