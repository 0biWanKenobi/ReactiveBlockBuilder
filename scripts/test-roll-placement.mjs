import assert from 'node:assert/strict';

export async function testRollPlacement(page) {
	const errors = [];
	page.on('pageerror', (error) => errors.push(error.message));
	await page.goto('/', { waitUntil: 'networkidle' });

	const canvas = page.locator('.main-pane .sheet-document');
	const editorMode = page.getByRole('group', { name: 'Editor mode', exact: true });
	const play = async (on) => {
		await editorMode.getByRole('button', { name: on ? 'Play' : 'Design' }).click();
		await page.waitForTimeout(650);
	};
	const viewport = page.viewportSize();
	const inside = (box, area, message) => {
		assert(box.y >= area.y - 1, `${message}: top cut off (${box.y} < ${area.y})`);
		assert(
			box.y + box.height <= area.y + area.height + 1,
			`${message}: bottom cut off (${box.y + box.height} > ${area.y + area.height})`
		);
	};

	await canvas.waitFor({ state: 'visible' });
	const original = await canvas.evaluate((element) => element.editor.getJSON());
	// Plain values to push the rollable one down the page.
	const filler = Array.from({ length: 30 }, () => ({
		type: 'formula',
		attrs: { field: 'STR', showLabel: false }
	}));
	try {
		await canvas.evaluate(
			(element, filler) =>
				element.editor.commands.setContent({
					type: 'doc',
					content: [
						{
							type: 'formula',
							attrs: { field: 'LONGSWORD_DMG', label: 'Opener', showLabel: true }
						},
						{
							type: 'element',
							attrs: {
								properties: Array.from({ length: 20 }, (_, i) => ({
									label: `Hit ${i + 1}`,
									field: 'LONGSWORD_DMG'
								})),
								notes: [],
								clickAction: 'properties'
							}
						},
						...filler,
						{ type: 'formula', attrs: { field: 'LONGSWORD_DMG', label: 'Damage', showLabel: true } }
					]
				}),
			filler
		);
		await play(true);

		// A value at the bottom of the screen opens its popover above, fully visible.
		const rollButton = canvas.getByRole('button', { name: /^Roll Damage:/ });
		await rollButton.evaluate((node) => node.scrollIntoView({ block: 'end' }));
		await rollButton.click();
		const popover = page.getByRole('dialog', { name: 'Roll result for Damage' });
		await popover.waitFor({ state: 'visible' });
		await page.waitForTimeout(250); // let the pop-in finish
		const trigger = await rollButton.boundingBox();
		const above = await popover.boundingBox();
		assert(trigger.y + trigger.height > viewport.height - 80, 'The value sits near the bottom');
		assert(above.y + above.height <= trigger.y, 'The popover flips above its value');
		inside(above, { y: 0, height: viewport.height }, 'Flipped popover');
		await page.keyboard.press('Escape');
		await popover.waitFor({ state: 'detached' });

		// Near the top there is room below, so it stays there.
		const opener = canvas.getByRole('button', { name: /^Roll Opener:/ });
		await opener.scrollIntoViewIfNeeded();
		await opener.click();
		const below = page.getByRole('dialog', { name: 'Roll result for Opener' });
		await below.waitFor({ state: 'visible' });
		await page.waitForTimeout(250);
		const top = await opener.boundingBox();
		assert((await below.boundingBox()).y >= top.y + top.height, 'The popover opens below');
		await page.keyboard.press('Escape');
		await below.waitFor({ state: 'detached' });

		// Details of an element with many properties: the last one's rolls stay in view.
		await canvas.locator('.rbb-element-block').first().scrollIntoViewIfNeeded();
		await canvas.locator('.rbb-element-block').first().click();
		const details = page.locator('dialog.rbb-dialog');
		await details.waitFor({ state: 'visible' });
		const last = details.getByRole('button', { name: /^Roll( again)? Hit 20$/ });
		for (let i = 0; i < 5; i++) {
			await last.click();
			await page.waitForTimeout(400); // rows slide in, then the list scrolls
		}
		const rolls = details.getByLabel('Last rolls of Hit 20', { exact: true });
		assert.equal(await rolls.locator('.rbb-element-roll-row').count(), 5);
		// The list scrolls inside the dialog: measure against that scroller, or the screen.
		const area = await rolls.evaluate((node) => {
			let scroller = node.parentElement;
			while (scroller && scroller.scrollHeight <= scroller.clientHeight) {
				scroller = scroller.parentElement;
			}
			const rect = (scroller ?? document.documentElement).getBoundingClientRect();
			const y = Math.max(rect.top, 0);
			return { y, height: Math.min(rect.bottom, innerHeight) - y };
		});
		assert((await details.locator('.rbb-element-property').count()) >= 20);
		inside(await rolls.boundingBox(), area, 'Rolls of the last property');
		await details.locator('.rbb-dialog-button').click();
		await details.waitFor({ state: 'detached' });

		assert.deepEqual(errors, []);
		return 'Roll placement: popover flips above, modal rolls stay visible passed';
	} finally {
		for (let i = 0; i < 3 && (await page.locator('dialog[open]').count()) > 0; i++) {
			await page.keyboard.press('Escape');
		}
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
