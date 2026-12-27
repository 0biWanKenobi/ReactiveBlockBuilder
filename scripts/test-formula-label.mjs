export async function testFormulaLabel(page) {
	const check = (condition, message) => {
		if (!condition) throw new Error(message);
	};
	const canvas = page.locator('.main-pane .sheet-document');
	const source = page.getByRole('textbox', { name: 'Sheet Definition', exact: true });
	const original = await canvas.evaluate((element) => element.editor.getJSON());
	const code = (value) =>
		source.evaluate(async (element, next) => {
			const url = performance
				.getEntriesByType('resource')
				.map((entry) => entry.name)
				.find((name) => name.includes('/codemirror.js'));
			const { EditorView } = await import(url);
			const view = EditorView.findFromDOM(element);
			if (next !== undefined) {
				view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: next } });
			}
			return view.state.doc.toString();
		}, value);
	// The source drawer starts closed: open the Sheet definition first.
	await page.getByRole('button', { name: '{ } Definition', exact: true }).click();
	await page.getByRole('menuitem', { name: 'Sheet', exact: true }).click();
	await source.waitFor();
	const originalSource = await code();
	const attrs = () => canvas.evaluate((element) => element.editor.state.doc.firstChild.attrs);
	const formula = canvas.locator('.rbb-formula');
	try {
		await canvas.evaluate((element) =>
			element.editor
				.chain()
				.setMeta('rbbCustomNodeSync', true)
				.setContent({
					type: 'doc',
					content: [{ type: 'formula', attrs: { field: 'STR', showLabel: false } }]
				})
				.run()
		);
		check((await attrs()).label === '', 'Formula label defaults to an empty string');
		await page.locator('#sync-sheet-json').evaluate((element) => element.click());
		const saved = JSON.parse(await code());
		saved.document.content[0].attrs.showLabel = true;
		saved.document.content[0].attrs.label = 'Strength';
		await code(JSON.stringify(saved));
		await page.locator('#apply-sheet-json').evaluate((element) => element.click());
		check((await attrs()).showLabel === true, 'JSON apply stores showLabel: true');
		check(
			(await formula.innerText()).replace(/\s/g, '') === 'Strength:18',
			`JSON apply must display Strength:18, got ${await formula.innerText()}`
		);

		await canvas.evaluate((element) => element.editor.commands.setNodeSelection(0));
		const label = page.getByRole('textbox', { name: 'Selected formula label', exact: true });
		check((await label.inputValue()) === 'Strength', 'Sidepane reflects imported label');
		await label.fill('Might');
		check((await attrs()).label === 'Might', 'Sidepane stores label edits');
		check(
			(await formula.innerText()).replace(/\s/g, '') === 'Might:18',
			'Sidepane label edits update preview'
		);
		// The eye at the end of the label input shows or hides the label on the sheet.
		const toggle = page.getByRole('button', { name: /label on the sheet$/ });
		check(
			(await toggle.getAttribute('aria-pressed')) === 'true',
			'Eye toggle reports the label as shown'
		);
		// The Definition drawer covers the inspector; click the toggle directly.
		await toggle.evaluate((element) => element.click());
		check((await attrs()).showLabel === false, 'Sidepane stores showLabel: false');
		check((await formula.innerText()).trim() === '18', 'Sidepane hides label without boolean text');
		check(await label.isDisabled(), 'Hidden label input is disabled');
		check(
			(await page.getByRole('status').filter({ hasText: 'Label hidden' }).count()) === 1,
			'Hiding the label announces the choice'
		);
		await toggle.evaluate((element) => element.click());
		check(!(await label.isDisabled()), 'Shown label input is enabled again');
		check((await attrs()).showLabel === true, 'Sidepane stores showLabel: true');
		check((await formula.innerText()).replace(/\s/g, '') === 'Might:18', 'Sidepane shows label');
		await label.fill('');
		check((await formula.innerText()).trim() === '18', 'Empty label displays no prefix');
		await label.fill('Might');
		await page.locator('#sync-sheet-json').evaluate((element) => element.click());
		check(
			JSON.parse(await code()).document.content[0].attrs.showLabel === true,
			'JSON export keeps label'
		);
		check(
			JSON.parse(await code()).document.content[0].attrs.label === 'Might',
			'JSON export keeps label'
		);
		saved.document.content[0].attrs.showLabel = false;
		await code(JSON.stringify(saved));
		await page.locator('#apply-sheet-json').evaluate((element) => element.click());
		check((await formula.innerText()).trim() === '18', 'JSON apply hides label again');
		return 'Formula showLabel: JSON apply, sidepane toggles and JSON export passed';
	} finally {
		await canvas.evaluate(
			(element, document) =>
				element.editor.chain().setMeta('rbbCustomNodeSync', true).setContent(document).run(),
			original
		);
		await code(originalSource);
	}
}

export async function testCustomFormulaLabel(page) {
	const check = (condition, message) => {
		if (!condition) throw new Error(message);
	};
	const canvas = page.locator('.main-pane .sheet-document');
	const original = await canvas.evaluate((element) => element.editor.getJSON());
	const storage = await page.evaluate(() => Object.fromEntries(Object.entries(localStorage)));
	const childId = 'formula-label-regression-child';
	const parentId = 'formula-label-regression-parent';
	try {
		await page.evaluate(
			async ({ childId, parentId }) => {
				const { createDefinition, makeInstance } = await import('/src/lib/custom-blocks/model.ts');
				const child = createDefinition(
					'Formula label regression child',
					{
						type: 'container',
						content: [
							{
								type: 'formula',
								attrs: {
									nodeId: 'formula',
									field: 'STR',
									label: 'Definition label',
									showLabel: false
								}
							}
						]
					},
					{ get: () => undefined, list: () => [] }
				);
				child.typeId = childId;
				const parent = createDefinition(
					'Formula label regression parent',
					{
						type: 'container',
						content: [makeInstance(child)]
					},
					{ get: (id) => (id === childId ? child : undefined), list: () => [child] }
				);
				parent.typeId = parentId;
				for (const definition of [child, parent]) {
					localStorage.setItem(
						'rbb:custom-blocks/' + definition.typeId + '.json',
						JSON.stringify(definition)
					);
				}
			},
			{ childId, parentId }
		);
		await page.reload({ waitUntil: 'networkidle' });
		await page
			.getByRole('button', { name: 'Edit Formula label regression parent', exact: true })
			.waitFor();
		// A reload closes the Definition drawer, which the JSON roundtrips below need.
		await page.getByRole('button', { name: '{ } Definition', exact: true }).click();
		await page
			.getByRole('menu', { name: 'View Definition Menu' })
			.getByText('Sheet', { exact: true })
			.click();
		for (const [typeId, position] of [
			[childId, 1],
			[parentId, 2]
		]) {
			await canvas.evaluate(async (element, typeId) => {
				const { makeInstance } = await import('/src/lib/custom-blocks/model.ts');
				const definition = JSON.parse(
					localStorage.getItem('rbb:custom-blocks/' + typeId + '.json')
				);
				element.editor
					.chain()
					.command(({ tr }) => {
						tr.setMeta('rbbCustomNodeSync', true);
						return true;
					})
					.setContent({ type: 'doc', content: [makeInstance(definition)] })
					.run();
			}, typeId);
			await canvas.evaluate(
				(element, position) => element.editor.commands.setNodeSelection(position),
				position
			);
			const label = page.getByRole('textbox', { name: 'Selected formula label', exact: true });
			const toggle = page.getByRole('button', { name: /label on the sheet$/ });
			const formula = canvas.locator('.rbb-formula');
			for (const showLabel of [true, false]) {
				await toggle.evaluate((element) => element.click());
				// The label can only be edited while it is shown.
				if (showLabel) await label.fill('Might');
				check(
					(await canvas.evaluate(
						(element, position) => element.editor.state.doc.nodeAt(position).attrs.showLabel,
						position
					)) === showLabel,
					`${typeId}: sidepane must store showLabel: ${showLabel}`
				);
				check(
					(await formula.innerText()).replace(/\s/g, '') === (showLabel ? 'Might:18' : '18'),
					`${typeId}: preview must reflect showLabel: ${showLabel}`
				);
				await page.locator('#sync-sheet-json').evaluate((element) => element.click());
				await page.locator('#apply-sheet-json').evaluate((element) => element.click());
				check(
					(await formula.innerText()).replace(/\s/g, '') === (showLabel ? 'Might:18' : '18'),
					`${typeId}: JSON roundtrip must preserve showLabel: ${showLabel}`
				);
				await canvas.evaluate(
					(element, position) => element.editor.commands.setNodeSelection(position),
					position
				);
				check(
					(await label.inputValue()) === 'Might',
					`${typeId}: JSON roundtrip keeps edited label`
				);
			}
		}
		return 'Direct and nested custom formula label edits and toggles and JSON roundtrips passed';
	} finally {
		await page.evaluate((storage) => {
			for (const key of Object.keys(localStorage))
				if (!(key in storage)) localStorage.removeItem(key);
			for (const [key, value] of Object.entries(storage)) localStorage.setItem(key, value);
		}, storage);
		await page.reload({ waitUntil: 'networkidle' });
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
