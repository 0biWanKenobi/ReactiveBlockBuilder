import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { testContainerContextMenu } from './test-container-context-menu.mjs';
import { testTextSpans } from './test-text-spans.mjs';

const browser = await chromium.launch({ headless: true });
try {
	const context = await browser.newContext({
		viewport: { width: 1440, height: 900 },
		permissions: ['clipboard-read', 'clipboard-write']
	});
	const page = await context.newPage();
	await page.goto('http://127.0.0.1:5189/', { waitUntil: 'networkidle' });
	const selectDefinition = async (kind) => {
		await page
			.getByRole('group', { name: 'Tabs', exact: true })
			.getByRole('button', { name: 'Definition' })
			.click();

		await page
			.getByRole('menu', { name: 'View Definition Menu' })
			.getByRole('menuitem', { name: kind, exact: true })
			.click();

		await page
			.locator('.source-heading strong')
			.getByText(kind === 'Sheet' ? 'Sheet Definition' : 'Formula Definitions', { exact: true })
			.waitFor();
	};

	const openDefinition = () => selectDefinition('Sheet');
	const openFormulas = () => selectDefinition('Formulas');
	const closeSources = () =>
		page.locator('.slide-up').getByRole('button', { name: 'Close', exact: true }).click();

	await testTextSpans(page);
	await testContainerContextMenu(page);

	const header = page.locator('.sheet-content .sheet-header').first();
	await header.click({ button: 'right' });
	const contextAction = page.getByRole('menuitem', {
		name: 'Save as custom block',
		exact: true
	});
	await contextAction.waitFor({ state: 'visible' });
	// Clicking elsewhere dismisses the menu without consuming the click.
	await page.locator('.topbar h1').click();
	await contextAction.waitFor({ state: 'hidden' });
	// Opening the menu again must still allow its own action to run.
	await header.click({ button: 'right' });
	await contextAction.waitFor({ state: 'visible' });
	await page.getByRole('menuitem', { name: 'Save as custom block' }).click();
	const modal = page.getByRole('dialog', { name: 'Custom block definition editor' });
	await modal.waitFor({ timeout: 5000 });
	await modal.getByLabel('Custom block name').fill('Test Header');
	await modal.getByRole('button', { name: 'Save definition' }).click();
	const confirm = page.getByRole('dialog', { name: 'Custom block saved', exact: true });
	await confirm.waitFor();
	await confirm.getByRole('button', { name: 'Replace original' }).click();

	const instance = page.locator('.sheet-content [data-custom-block-type="sheet-header"]').first();
	await instance.waitFor({ state: 'visible' });
	const title = instance.locator('.sheet-title').first();
	assert.match(await title.innerText(), /THE WANDERING ARTIFICER/);

	// Nested text remains editable as a value, inside the expanded Sheet JSON.
	await title.click();
	await page.keyboard.press('End');
	await page.keyboard.insertText('!');
	assert.match(await title.innerText(), /!/);

	// Custom block structure is protected in the sheet, but leaf values are editable.
	const beforeChildren = await instance.locator('[data-sheet-text], [data-sheet-block]').count();
	await title.click();
	await page.keyboard.press('Home');
	await page.keyboard.press('Shift+End');
	await page.keyboard.press('Backspace');
	const afterChildren = await instance.locator('[data-sheet-text], [data-sheet-block]').count();
	assert.equal(
		afterChildren,
		beforeChildren,
		'Cannot delete custom block descendants individually'
	);
	// Restore the edited value for the export/import assertion.
	await title.click();
	await page.keyboard.press('End');
	await page.keyboard.insertText('!');
	assert.match(await title.innerText(), /!/);

	const source = page.locator('.source-panel').first().locator('.cm-content');
	await openDefinition();
	await page.locator('#sync-sheet-json').click();
	await source.click();
	await page.keyboard.press('ControlOrMeta+A');
	await page.keyboard.press('ControlOrMeta+C');
	const serialized = JSON.parse(await page.evaluate(() => navigator.clipboard.readText()));
	assert.equal(serialized.themeId, 'default');
	assert.equal('css' in serialized, false);
	const expanded = serialized.document.content[0];
	assert.equal(expanded.type, 'container');
	assert.equal(expanded.attrs.customNode, true);
	assert.equal(expanded.attrs.typeId, 'sheet-header');
	assert(expanded.content.length > 0, 'Instance children are serialized');
	assert.equal(expanded.attrs.values, undefined);
	await closeSources();

	// Delete works in both tools, after selecting the instance root in Edit mode.
	for (const tool of ['Edit', 'Drag']) {
		await page.getByRole('button', { name: tool, exact: true }).click();
		await title.click();
		const deleteSelected = page.getByRole('button', { name: 'Delete selected block', exact: true });
		const deleteCustom = page.getByRole('button', { name: 'Delete custom block', exact: true });
		if (tool === 'Edit') {
			assert.equal(
				await deleteSelected.count(),
				0,
				'Internal blocks cannot be deleted individually'
			);
			await page.getByRole('button', { name: 'Select parent container', exact: true }).click();
			assert.equal(
				await deleteCustom.isVisible(),
				true,
				'Edit mode can delete the selected enclosing instance'
			);
		} else {
			assert.equal(await page.locator('.selection-heading strong').innerText(), 'container');
			assert.equal(
				await deleteSelected.isVisible(),
				true,
				'Drag mode can delete the selected instance'
			);
		}
		assert.equal(
			await page.getByLabel('Selected block CSS classes').count(),
			0,
			'Custom block classes remain definition-owned'
		);
		await (tool === 'Edit' ? deleteCustom : deleteSelected).click();
		assert.equal(
			await instance.count(),
			0,
			`${tool}: Delete removes the whole custom block instance`
		);
		assert.equal(
			await page.getByRole('button', { name: 'Edit Test Header', exact: true }).count(),
			1,
			'Deleting an instance keeps its library definition'
		);
		await openDefinition();
		await source.click();
		await page.keyboard.press('ControlOrMeta+A');
		await page.keyboard.insertText(JSON.stringify(serialized));
		await page.locator('#apply-sheet-json').click();
		await closeSources();
		await instance.waitFor({ state: 'visible' });
	}

	await page.reload({ waitUntil: 'networkidle' });
	await page.getByRole('button', { name: 'Edit Test Header' }).waitFor();
	const importSource = page.locator('.source-panel').first().locator('.cm-content');
	await openDefinition();
	await importSource.click();
	await page.keyboard.press('ControlOrMeta+A');
	await page.keyboard.insertText(JSON.stringify(serialized));
	await page.locator('#apply-sheet-json').click();
	assert.match(
		await page
			.locator('.sheet-content [data-custom-block-type="sheet-header"] .sheet-title')
			.first()
			.innerText(),
		/!/
	);

	const missing = structuredClone(serialized);
	missing.document.content[0].attrs.typeId = 'not-installed';
	await importSource.click();
	await page.keyboard.press('ControlOrMeta+A');
	await page.keyboard.insertText(JSON.stringify(missing));
	await page.locator('#apply-sheet-json').click();
	assert.match(
		await page.locator('[role="status"]').innerText(),
		/Import failed: Missing custom block definition: not-installed/
	);
	assert.equal(
		await page.locator('.sheet-content [data-custom-block-type="sheet-header"]').count(),
		1
	);

	// Snapshot the document before attempting an invalid formula import.
	await page.locator('#sync-sheet-json').click();
	await source.click();
	await page.keyboard.press('ControlOrMeta+A');
	await page.keyboard.press('ControlOrMeta+C');

	const documentBefore = JSON.parse(await page.evaluate(() => navigator.clipboard.readText()));

	// Switch to the dedicated Formulas definition.
	await openFormulas();

	const formulaSource = page.locator('.source-panel .cm-content');

	await page.locator('#sync-sheet-json').click();
	await formulaSource.click();
	await page.keyboard.press('ControlOrMeta+A');
	await page.keyboard.press('ControlOrMeta+C');

	const formulasBefore = JSON.parse(await page.evaluate(() => navigator.clipboard.readText()));

	// Attempt to import a formula field with an invalid identifier.
	const invalidFormulas = structuredClone(formulasBefore);
	invalidFormulas['NOT A VALID ID'] = {
		id: 'NOT A VALID ID',
		formula: '42'
	};

	await formulaSource.click();
	await page.keyboard.press('ControlOrMeta+A');
	await page.keyboard.insertText(JSON.stringify(invalidFormulas));
	await page.locator('#apply-sheet-json').click();

	assert.match(
		await page.locator('[role="status"]').innerText(),
		/Import failed: Invalid formula field/
	);

	// Verify that the reactive formula state was not modified.
	await page.locator('#sync-sheet-json').click();
	await formulaSource.click();
	await page.keyboard.press('ControlOrMeta+A');
	await page.keyboard.press('ControlOrMeta+C');

	const formulasAfter = JSON.parse(await page.evaluate(() => navigator.clipboard.readText()));

	assert.deepEqual(
		formulasAfter,
		formulasBefore,
		'Rejected formula import must preserve all existing fields'
	);

	// Verify that the document was not modified either.
	await openDefinition();

	await page.locator('#sync-sheet-json').click();
	await source.click();
	await page.keyboard.press('ControlOrMeta+A');
	await page.keyboard.press('ControlOrMeta+C');

	const documentAfter = JSON.parse(await page.evaluate(() => navigator.clipboard.readText()));

	assert.deepEqual(
		documentAfter,
		documentBefore,
		'Rejected formula import must preserve the sheet document'
	);

	await closeSources();

	// The JSON editor has an explicit Apply action. Save must not silently
	// discard unapplied JSON edits and keep the older preview tree.
	await page.getByRole('button', { name: 'Edit Test Header' }).click();
	const editModal = page.getByRole('dialog', { name: 'Custom block definition editor' });
	await editModal.waitFor();
	await editModal.getByRole('button', { name: 'Structure', exact: true }).click();
	const structureSource = editModal.getByRole('textbox', {
		name: 'Custom block structure JSON',
		exact: true
	});
	await structureSource.click();
	await page.keyboard.press('ControlOrMeta+End');
	await page.keyboard.insertText(' ');
	await editModal.getByRole('button', { name: 'Save definition' }).click();
	assert.match(await editModal.getByRole('alert').innerText(), /Unapplied JSON changes/);
	await editModal.getByRole('button', { name: 'From preview' }).click();
	await page
		.getByRole('dialog', { name: 'Replace your JSON draft?', exact: true })
		.getByRole('button', { name: 'Replace JSON draft', exact: true })
		.click();

	// Unsaved CSS must not leak from the preview into the sheet behind the modal.
	const originalColor = await page
		.locator('.sheet-content [data-custom-block-type="sheet-header"] .sheet-title')
		.first()
		.evaluate((node) => getComputedStyle(node).color);
	await editModal.getByRole('button', { name: 'CSS', exact: true }).click();
	const cssSource = editModal.getByRole('textbox', { name: 'Custom block CSS', exact: true });
	await cssSource.click();
	await page.keyboard.press('ControlOrMeta+A');
	await page.keyboard.insertText('.sheet-title { color: rgb(1, 2, 3) !important; }');
	const sheetColor = await page
		.locator('.sheet-content [data-custom-block-type="sheet-header"] .sheet-title')
		.first()
		.evaluate((node) => getComputedStyle(node).color);
	assert.equal(sheetColor, originalColor, 'Draft CSS must be scoped to modal preview');
	await editModal.getByRole('button', { name: 'Save definition' }).click();
	await editModal.waitFor({ state: 'hidden', timeout: 2500 });
	console.log('Import atomicity, unapplied JSON protection, CSS draft containment passed');

	// End-to-end nested definitions: definition value changes leave existing
	// instances unchanged. New instances copy the saved definition values.
	const childDefinition = {
		typeId: 'test-nested-child',
		name: 'Nested Child',
		rootClass: '',
		structure: {
			type: 'container',
			attrs: { nodeId: 'child-root', class: 'child-root' },
			content: [
				{
					type: 'textBlock',
					attrs: { nodeId: 'child-leaf', class: 'child-label' },
					content: [{ type: 'text', text: 'Global child default' }]
				}
			]
		}
	};
	const parentDefinition = {
		typeId: 'test-nested-parent',
		name: 'Nested Parent',
		rootClass: '',
		structure: {
			type: 'container',
			attrs: { nodeId: 'parent-root', class: 'parent-root' },
			content: [
				{
					...structuredClone(childDefinition.structure),
					attrs: {
						...childDefinition.structure.attrs,
						customNode: true,
						nodeId: 'nested-slot',
						typeId: 'test-nested-child',
						instanceId: 'definition-nested-slot'
					}
				}
			]
		}
	};
	await page.evaluate(
		([child, parent]) => {
			localStorage.setItem('rbb:custom-blocks/' + child.typeId + '.json', JSON.stringify(child));
			localStorage.setItem('rbb:custom-blocks/' + parent.typeId + '.json', JSON.stringify(parent));
		},
		[childDefinition, parentDefinition]
	);
	await page.reload({ waitUntil: 'networkidle' });
	const nestedSheet = {
		version: 1,
		themeId: 'default',
		document: {
			type: 'doc',
			content: [
				{
					...structuredClone(parentDefinition.structure),
					attrs: {
						...parentDefinition.structure.attrs,
						customNode: true,
						typeId: 'test-nested-parent',
						instanceId: 'sheet-parent'
					}
				},
				{
					...structuredClone(childDefinition.structure),
					attrs: {
						...childDefinition.structure.attrs,
						customNode: true,
						typeId: 'test-nested-child',
						instanceId: 'sheet-child'
					}
				}
			]
		}
	};
	const nestedSource = page.locator('.source-panel').first().locator('.cm-content');
	await openDefinition();
	await nestedSource.click();
	await page.keyboard.press('ControlOrMeta+A');
	await page.keyboard.insertText(JSON.stringify(nestedSheet));
	await page.locator('#apply-sheet-json').click();
	await closeSources();
	assert.equal(
		await page.locator('.sheet-content .parent-root .child-label').first().innerText(),
		'Global child default'
	);
	// Dragging a nested component on the sheet must expose only the outer
	// custom-block handle, not the child definition's internal structure.
	await page.getByRole('button', { name: 'Drag', exact: true }).first().click();
	await page.locator('.sheet-content .parent-root .child-label').first().hover();
	const handles = page.locator(
		'.sheet-content .rbb-block-drag-rail:not([hidden]) .rbb-block-drag-handle'
	);
	assert.equal(await handles.count(), 1, 'Nested child should have no separate sheet drag handle');
	await page.getByRole('button', { name: 'Edit', exact: true }).first().click();

	await page.getByRole('button', { name: 'Edit Nested Parent' }).click();
	const parentModal = page.getByRole('dialog', { name: 'Custom block definition editor' });
	await parentModal.locator('.preview .child-label').fill('Parent definition value');
	await parentModal.getByRole('button', { name: 'Save definition' }).click();
	await parentModal.waitFor({ state: 'hidden' });
	assert.equal(
		await page.locator('.sheet-content .parent-root .child-label').first().innerText(),
		'Global child default'
	);

	// Live definition evolution: insert a sibling before the nested component
	// while preserving existing instance values in the open sheet.
	await page.getByRole('button', { name: 'Edit Nested Parent' }).click();
	const evolutionModal = page.getByRole('dialog', { name: 'Custom block definition editor' });
	await evolutionModal.getByRole('button', { name: 'Structure', exact: true }).click();
	const definitionJSON = evolutionModal.getByRole('textbox', {
		name: 'Custom block structure JSON',
		exact: true
	});
	await definitionJSON.click();
	await page.keyboard.press('ControlOrMeta+A');
	await page.keyboard.press('ControlOrMeta+C');
	const structure = JSON.parse(await page.evaluate(() => navigator.clipboard.readText()));
	structure.content.unshift({
		type: 'textBlock',
		attrs: { nodeId: 'new-sibling', class: 'new-sibling' },
		content: [{ type: 'text', text: 'Added later' }]
	});
	await definitionJSON.click();
	await page.keyboard.press('ControlOrMeta+A');
	await page.keyboard.insertText(JSON.stringify(structure));
	await evolutionModal.getByRole('button', { name: 'Apply JSON' }).click();
	await evolutionModal.getByRole('button', { name: 'Save definition' }).click();
	await evolutionModal.waitFor({ state: 'hidden' });
	assert.equal(
		await page.locator('.sheet-content .parent-root .new-sibling').first().innerText(),
		'Added later'
	);
	assert.equal(
		await page.locator('.sheet-content .parent-root .child-label').first().innerText(),
		'Global child default'
	);
	assert.equal(
		await page
			.locator('.sheet-content > div .child-root')
			.last()
			.locator('.child-label')
			.innerText(),
		'Global child default'
	);

	await page.getByRole('button', { name: 'Edit Nested Parent' }).click();
	const parentAgain = page.getByRole('dialog', { name: 'Custom block definition editor' });
	await parentAgain.getByRole('button', { name: 'Drag', exact: true }).click();
	await parentAgain.locator('.preview .child-label').click();
	await parentAgain.getByRole('button', { name: 'Edit definition' }).click();
	await page
		.getByRole('dialog', { name: 'Custom block definition editor' })
		.getByLabel('Custom block name')
		.fill('Renamed Child');
	await page
		.getByRole('dialog', { name: 'Custom block definition editor' })
		.getByRole('button', { name: 'Save definition' })
		.click();
	await page
		.getByRole('dialog', { name: 'Custom block definition editor' })
		.getByText('Nested Parent')
		.waitFor();
	await page
		.getByRole('dialog', { name: 'Custom block definition editor' })
		.getByRole('button', { name: 'Close editor' })
		.click();
	console.log('Nested definition editing, preserved instance values and navigation passed');
} finally {
	await browser.close();
}
