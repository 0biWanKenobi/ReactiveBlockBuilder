import { document, formulas } from './fixtures/wizard-20.mjs';

/** Loads the level 20 wizard fixture into the live editor and checks that it renders cleanly. */
export async function testWizardFixture(page) {
	const check = (condition, message) => {
		if (!condition) throw new Error(message);
	};
	const pageErrors = [];
	page.on('pageerror', (error) => pageErrors.push(error.message));
	const canvas = page.locator('.main-pane .sheet-document');

	// Every field a block shows, toggles or rolls must exist.
	const fields = new Set();
	let formulaBlocks = 0;
	const walk = (node) => {
		if (node.type === 'formula') formulaBlocks++;
		if (node.type === 'formula' || node.type === 'checkmark') fields.add(node.attrs.field);
		if (node.type === 'element') {
			for (const property of node.attrs.properties) fields.add(property.field);
			if (node.attrs.rollField) fields.add(node.attrs.rollField);
		}
		for (const child of node.content ?? []) walk(child);
	};
	walk(document);
	const missing = [...fields].filter((id) => !formulas[id]);
	check(!missing.length, `Fields missing from formulas: ${missing.join(', ')}`);

	// Replace the app's sheet in place (it is a $state proxy), then resolve every formula.
	const unresolved = await page.evaluate(async (formulas) => {
		const loaded = (path) =>
			performance
				.getEntriesByType('resource')
				.map((entry) => entry.name)
				.find((name) => name.includes(path)) ?? path;
		const { sheet } = await import(loaded('/src/lib/editor/editor.svelte.ts'));
		const { resolve } = await import(loaded('/src/lib/formula/engine.ts'));
		for (const id of Object.keys(sheet)) delete sheet[id];
		Object.assign(sheet, formulas);
		const failed = [];
		for (const id of Object.keys(formulas)) {
			try {
				resolve(sheet, id);
			} catch (error) {
				failed.push(`${id}: ${error.message}`);
			}
		}
		return failed;
	}, formulas);
	check(!unresolved.length, `Formulas that do not resolve:\n  ${unresolved.join('\n  ')}`);

	const milliseconds = await canvas.evaluate(
		(element, document) =>
			new Promise((done) => {
				const started = performance.now();
				element.editor.commands.setContent(document);
				requestAnimationFrame(() => requestAnimationFrame(() => done(performance.now() - started)));
			}),
		document
	);
	const formulaViews = canvas.locator('[data-sheet-block="formula"]');
	await page.waitForFunction(
		(count) =>
			document.querySelectorAll('.main-pane [data-sheet-block="formula"]').length === count,
		formulaBlocks
	);

	const topLevel = await canvas.evaluate((element) => element.editor.state.doc.childCount);
	check(
		topLevel === document.content.length,
		`Expected ${document.content.length} top-level blocks, got ${topLevel}`
	);
	const errors = await page.locator('.rbb-formula-error').allInnerTexts();
	check(!errors.length, `Formula errors rendered: ${errors.slice(0, 5).join(' | ')}`);
	check(!pageErrors.length, `Page errors:\n  ${pageErrors.join('\n  ')}`);

	const blocks = await canvas.evaluate((element) => {
		let count = 0;
		element.editor.state.doc.descendants((node) => {
			if (!node.isText) count++;
		});
		return count;
	});
	const line = `${blocks} blocks, ${Object.keys(formulas).length} formulas, ${await formulaViews.count()} formula views, setContent+render ${Math.round(milliseconds)} ms`;
	console.log(`  wizard fixture: ${line}`);
	return line;
}
