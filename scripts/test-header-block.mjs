import assert from 'node:assert/strict';

const canvasOf = (page) => page.locator('.main-pane .sheet-document');

const setContent = (page, content) =>
	canvasOf(page).evaluate((element, content) => {
		element.editor
			.chain()
			.command(({ tr }) => !!tr.setMeta('rbbCustomNodeSync', true))
			.setContent({ type: 'doc', content })
			.run();
	}, content);

/** Types and texts of the blocks the first header holds. */
const added = (page) =>
	canvasOf(page).evaluate((element) => {
		let header;
		element.editor.state.doc.descendants((node) => {
			if (node.type.name === 'header') header ??= node;
		});
		return header.children.map((node) => node.attrs.typeId || node.textContent || node.type.name);
	});

const text = (value) => ({ type: 'textBlock', content: [{ type: 'text', text: value }] });
const header = (outputType, blockPosition, content = []) => ({
	type: 'header',
	attrs: { title: 'Spells', outputType, blockPosition },
	content
});

export async function testHeaderAddsBlocksAtItsPosition(page) {
	const add = canvasOf(page).getByRole('button', { name: 'Add block', exact: true });
	for (const [position, expected] of [
		['top', ['Edit this text', 'Old']],
		['bottom', ['Old', 'Edit this text']]
	]) {
		await setContent(page, [header('textBlock', position, [text('Old')]), text('After')]);
		await add.click();
		assert.deepEqual(await added(page), expected);
	}
	// The blocks are rendered below the header, inside its node.
	const card = await canvasOf(page).locator('.rbb-header-block').boundingBox();
	const block = await canvasOf(page)
		.locator('.rbb-header-content [data-sheet-content]')
		.boundingBox();
	const gap = block.y - card.y - card.height;
	assert.ok(gap >= 0 && gap < 12, `added blocks sit right below the header, got ${gap}px`);
	const selected = await canvasOf(page).evaluate(
		(element) => element.editor.state.selection.node?.textContent
	);
	assert.equal(selected, 'Edit this text', 'the new block is selected');

	// Saved with the document, and still addable in Play mode.
	const saved = await canvasOf(page).evaluate((element) => element.editor.getJSON().content);
	await setContent(page, saved);
	await page.locator('.topbar').getByRole('button', { name: 'Play' }).click();
	await page.locator('.sheet-frame.playing').waitFor();
	await add.click();
	assert.deepEqual(await added(page), ['Old', 'Edit this text', 'Edit this text']);
}

async function choose(page, scope, combobox, option) {
	await scope.getByRole('combobox', { name: combobox, exact: true }).click();
	await page.getByRole('option', { name: option, exact: true }).click();
}

export async function testSampleDiaryAddsEntries(page) {
	const diary = canvasOf(page).locator('[data-sheet-block="header"]').filter({ hasText: 'Diary' });
	const entries = diary.locator('.rbb-header-content > [data-sheet-content] > *');
	const before = await entries.count();
	await diary.getByRole('button', { name: 'Add block', exact: true }).click();
	assert.equal(await entries.count(), before + 1);
	assert.equal(await entries.last().getAttribute('data-custom-block-type'), 'diary-entry');
	assert.deepEqual(await entries.last().locator('.sheet-note, .diary-title').allInnerTexts(), [
		'Title',
		'Contents'
	]);

	// A saved copy of the sample still finds the block after a reload.
	const texts = await entries.allInnerTexts();
	await canvasOf(page).evaluate((element) =>
		localStorage.setItem('rbb:sheet/document.json', JSON.stringify(element.editor.getJSON()))
	);
	await page.reload({ waitUntil: 'networkidle' });
	await entries.nth(before).waitFor();
	assert.deepEqual(await entries.allInnerTexts(), texts);
	await diary.getByRole('button', { name: 'Add block', exact: true }).click();
	assert.equal(await entries.count(), before + 2);
}

export async function testHeaderSettingsInTheInspector(page) {
	const inspector = page.locator('#inspector-pane');
	const card = canvasOf(page).locator('.rbb-header-block');
	await setContent(page, [header('textBlock', 'bottom', [text('Old')])]);
	await card.getByText('Spells').click();
	await inspector.getByLabel('Selected header title', { exact: true }).fill('Weapons');
	await choose(page, inspector, 'On add', 'element');
	await choose(page, inspector, 'Position', 'Immediately below');
	await card.getByText('Weapons').waitFor();
	await card.getByRole('button', { name: 'Add block', exact: true }).click();
	assert.deepEqual(await added(page), ['element', 'Old']);

	// The item class shows on the blocks already there and on new ones, whatever their type.
	const items = (name) =>
		canvasOf(page).locator(`.rbb-header-content > [data-sheet-content] > .${name}`);
	const itemClass = inspector.getByLabel('Selected header item CSS classes', { exact: true });
	await card.getByText('Weapons').click();
	await itemClass.fill('weapon-row wide');
	assert.equal(await items('weapon-row.wide').count(), 2);
	await card.getByRole('button', { name: 'Add block', exact: true }).click();
	assert.equal(await items('weapon-row').count(), 3);
	await card.getByText('Weapons').click();
	await itemClass.fill('');
	assert.equal(await items('weapon-row').count(), 0);
	assert.equal(await items('sheet-element').count(), 2, 'the blocks keep their own class');
}

export async function testHeaderAsksForTheFormulaItAdds(page) {
	const add = canvasOf(page).getByRole('button', { name: 'Add block', exact: true });
	await setContent(page, [header('formula', 'bottom', [text('Old')])]);
	await add.click();
	await page.getByRole('dialog').waitFor();
	assert.deepEqual(await added(page), ['Old', 'formula']);
	await page.getByRole('dialog').getByRole('button', { name: 'Cancel', exact: true }).click();
	await page.getByRole('dialog').waitFor({ state: 'detached' });
	assert.deepEqual(await added(page), ['Old'], 'giving up removes the new block');
}

export async function testHeaderDropAsksOnlyOnce(page) {
	const dialog = page.getByRole('dialog');
	await setContent(page, [text('Only')]);
	await page
		.locator('#block-palette-pane')
		.getByRole('button', { name: 'Header' })
		.dragTo(canvasOf(page).getByText('Only'));
	await dialog.getByRole('textbox', { name: 'Title' }).fill('Spells');
	await dialog.getByRole('combobox', { name: 'On add', exact: true }).click();
	await page.getByRole('option', { name: 'element', exact: true }).click();
	await dialog.getByRole('combobox', { name: 'Position', exact: true }).click();
	await page.getByRole('option', { name: 'At the end' }).click();
	await dialog.getByRole('textbox', { name: 'Item class' }).fill('spell-row');
	await dialog.getByRole('button', { name: 'Confirm', exact: true }).click();
	await dialog.waitFor({ state: 'detached' });
	await canvasOf(page).getByRole('button', { name: 'Add block', exact: true }).click();
	assert.deepEqual(await added(page), ['element']);
	assert.equal(await canvasOf(page).locator('.sheet-element.spell-row').count(), 1);

	// Moving a configured header is a drop too: it must not be configured (or cancelled) again.
	await canvasOf(page).evaluate((element) => {
		const { editor } = element;
		editor.state.doc.forEach((node, pos) => {
			if (node.type.name === 'header') editor.commands.setNodeSelection(pos);
		});
		editor.view.dispatch(editor.state.tr.setMeta('uiEvent', 'drop'));
	});
	await page.evaluate(() => new Promise(requestAnimationFrame));
	assert.equal(await dialog.count(), 0);
}

export async function testHeaderWithCustomBlocks(page) {
	const withId = (node, nodeId) => ({ ...node, attrs: { ...node.attrs, nodeId } });
	const definition = (typeId, content) => ({
		typeId,
		name: typeId,
		rootClass: '',
		structure: { type: 'container', attrs: { class: typeId, nodeId: `${typeId}-root` }, content }
	});
	const definitions = [
		definition('spell', [withId(text('Fireball'), 'name')]),
		definition('spell-list', [
			withId(
				{ type: 'header', attrs: { ...header('spell', 'bottom').attrs, itemClass: 'spell-row' } },
				'header'
			)
		])
	];
	await page.evaluate((definitions) => {
		for (const block of definitions)
			localStorage.setItem(`rbb:custom-blocks/${block.typeId}.json`, JSON.stringify(block));
	}, definitions);
	await page.reload({ waitUntil: 'networkidle' });

	// A header inside a custom block, adding another custom block.
	const list = structuredClone(definitions[1].structure);
	Object.assign(list.attrs, { customNode: true, typeId: 'spell-list', instanceId: 'list-1' });
	await setContent(page, [list]);
	const add = canvasOf(page).getByRole('button', { name: 'Add block', exact: true });
	await add.click();
	await add.click();
	assert.deepEqual(await added(page), ['spell', 'spell']);
	assert.equal(await canvasOf(page).locator('.spell.spell-row').count(), 2);

	// Expanding the saved sheet from its definitions keeps what the header holds.
	const kept = await canvasOf(page).evaluate(async (element) => {
		const url = performance
			.getEntriesByType('resource')
			.map((entry) => entry.name)
			.find((name) => name.includes('/src/lib/custom-blocks/model.ts'));
		const { prepareDocument } = await import(url);
		const read = (id) => JSON.parse(localStorage.getItem(`rbb:custom-blocks/${id}.json`));
		const synced = prepareDocument(element.editor.getJSON(), { get: read });
		return synced.content[0].content[0].content.map((node) => node.attrs.typeId);
	});
	assert.deepEqual(kept, ['spell', 'spell']);

	// In the instance only the title is editable; the definition's editor has the rest.
	const inspector = page.locator('#inspector-pane');
	await canvasOf(page).getByText('Spells', { exact: true }).click();
	await inspector.getByLabel('Selected header title', { exact: true }).fill('Cantrips');
	await canvasOf(page).getByText('Cantrips', { exact: true }).waitFor();
	assert.equal(await inspector.getByRole('combobox').count(), 0);

	await page.getByRole('button', { name: 'Edit spell-list', exact: true }).click();
	const definitionCanvas = page.locator('.sheet-document').last();
	await definitionCanvas.getByText('Spells', { exact: true }).click();
	await choose(page, page, 'On add', 'element');
	const outputType = await definitionCanvas.evaluate(
		(element) => element.editor.state.selection.node.attrs.outputType
	);
	assert.equal(outputType, 'element');
}
