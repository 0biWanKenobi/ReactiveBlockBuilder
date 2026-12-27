import assert from 'node:assert/strict';
import { testFormulaDialog } from './test-formula-dialog.mjs';

/** Dialogs opened in a container of the host, as the Obsidian plugin does on mobile. */
export async function testDialogHost(page) {
	await page.goto('/?dialogs=hosted', { waitUntil: 'networkidle' });
	await page.locator('.main-pane .sheet-document').waitFor();
	const host = page.locator('.test-dialog-host');
	const palette = page.locator('#block-palette-pane');

	// Everything the formula dialog does must also work in a host.
	await testFormulaDialog(page);
	assert.equal(await page.locator('dialog.ui-dialog').count(), 0, 'No <dialog> with a host');
	assert.equal(await host.count(), 0, 'Closing a dialog closes its container');

	// Dismissing the container discards the draft, and the dialog can open again.
	const edit = palette.getByRole('button', { name: 'Edit formula STR_MOD', exact: true });
	const formula = host.getByRole('textbox', { name: 'Formula', exact: true });
	await edit.click();
	const original = await formula.inputValue();
	await formula.fill('1 + 1');
	await host.getByRole('button', { name: 'Dismiss' }).click();
	await host.waitFor({ state: 'detached' });
	await edit.click();
	assert.equal(await formula.inputValue(), original, 'Dismissing discards the draft');
	await host.getByRole('button', { name: 'Cancel', exact: true }).click();
	await host.waitFor({ state: 'detached' });

	// A short container scrolls the body; the actions stay in view.
	await edit.click();
	await host.evaluate((element) => (element.style.inset = '10% 25% auto'));
	await host.evaluate((element) => (element.style.height = '300px'));
	const frame = await host.boundingBox();
	const save = await host.getByRole('button', { name: 'Save', exact: true }).boundingBox();
	assert(save.y + save.height <= frame.y + frame.height, 'Save stays inside a short container');
	await host.getByRole('button', { name: 'Cancel', exact: true }).click();
	await host.waitFor({ state: 'detached' });

	// A sheet dialog keeps its theme and the state its component provides to the panels.
	const canvas = page.locator('.main-pane .sheet-document');
	await canvas.evaluate((element) =>
		element.editor
			.chain()
			.setMeta('rbbCustomNodeSync', true)
			.setContent({
				type: 'doc',
				content: [
					{
						type: 'element',
						attrs: {
							properties: [{ label: 'Damage', field: 'LONGSWORD_DMG' }],
							notes: [{ title: 'Versatile', content: 'Two hands.' }],
							clickAction: 'notes'
						}
					}
				]
			})
			.run()
	);
	await page
		.getByRole('group', { name: 'Editor mode', exact: true })
		.getByRole('button', { name: 'Play' })
		.click();
	await canvas.locator('.rbb-element-block').click();
	const details = host.locator('.rbb-dialog');
	await details.waitFor();
	assert.equal(await details.getByRole('radio', { name: 'Notes' }).isChecked(), true);
	await details.getByText('Versatile').waitFor();
	const background = (locator) =>
		locator.evaluate((element) => getComputedStyle(element).backgroundColor);
	assert.equal(
		await background(details),
		await background(page.locator('.sheet-content').first()),
		'A hosted sheet dialog keeps the sheet theme'
	);
	await details.locator('.rbb-dialog-button').click();
	await host.waitFor({ state: 'detached' });
	return 'Dialog host: formula dialog, dismiss, short container, sheet dialog passed';
}
