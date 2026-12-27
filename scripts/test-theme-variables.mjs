import assert from 'node:assert/strict';

/** Dialogs opened from the sheet work with a theme that leaves out `--sheet-*` variables. */
export async function testThemeVariables(page) {
	/** Every `--ui-*` color and radius, as resolved on the page and inside a sheet dialog. */
	const read = async (baseCSS) => {
		await page.goto('/', { waitUntil: 'domcontentloaded' });
		await page.evaluate((css) => localStorage.setItem('rbb:themes/default/base.css', css), baseCSS);
		await page.reload({ waitUntil: 'networkidle' });
		const canvas = page.locator('.main-pane .sheet-document');
		await canvas.waitFor();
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
								clickAction: 'properties'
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
		const dialog = page.locator('dialog.rbb-dialog');
		await dialog.waitFor();
		return dialog.evaluate((element) => {
			const names = [
				...['bg', 'bg-panel', 'bg-sunken', 'bg-hover', 'text', 'text-muted', 'text-faint'],
				...['text-accent', 'accent', 'text-on-accent', 'focus', 'highlight', 'border'],
				...['border-control', 'danger', 'danger-bg', 'danger-border']
			];
			const resolve = (parent) => {
				const probe = parent.appendChild(document.createElement('i'));
				const values = {};
				for (const name of names) {
					probe.style.backgroundColor = `var(--ui-${name})`;
					values[name] = getComputedStyle(probe).backgroundColor;
				}
				for (const size of ['s', 'm', 'l']) {
					probe.style.borderTopLeftRadius = `var(--ui-radius-${size})`;
					values[`radius-${size}`] = getComputedStyle(probe).borderTopLeftRadius;
				}
				probe.remove();
				return values;
			};
			return { host: resolve(document.body), dialog: resolve(element) };
		});
	};
	// Mixed from other tokens, so they differ from the host's own value.
	const mixed = ['bg-hover', 'danger-bg', 'danger-border'];
	const unset = 'rgba(0, 0, 0, 0)';

	const none = await read('.rbb-dialog { background: black; }');
	for (const [name, value] of Object.entries(none.dialog)) {
		if (mixed.includes(name)) assert.notEqual(value, unset, `--ui-${name} has a value`);
		else assert.equal(value, none.host[name], `--ui-${name} falls back to the host's`);
	}

	const some = await read('.rbb-dialog { --sheet-accent: rgb(1, 2, 3); --sheet-radius-md: 3px; }');
	assert.equal(some.dialog.accent, 'rgb(1, 2, 3)', 'A defined variable wins');
	assert.equal(some.dialog['radius-m'], '3px', 'A defined radius wins');
	assert.equal(some.dialog.text, some.host.text, 'The rest fall back');
	return 'Theme variables: none and some defined passed';
}
