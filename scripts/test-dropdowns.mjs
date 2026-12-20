import { clickOutside } from './browser-helpers.mjs';
import assert from 'node:assert/strict';

export async function testDropdowns(page) {
	await page.goto('/', { waitUntil: 'domcontentloaded' });
	// The theme selector lives in the Style drawer, which a page load closes; the
	// save-behaviour selector in the Blocks tab, which may not be the remembered tab.
	await page.getByRole('button', { name: '🖌️ Style', exact: true }).click();
	await page
		.locator('#block-palette-pane')
		.getByRole('button', { name: 'Blocks', exact: true })
		.click();
	// A design token as the browser renders it, so palette changes do not break the test.
	const token = (name) =>
		page.evaluate((name) => {
			const probe = document.createElement('div');
			probe.style.backgroundColor = `var(${name})`;
			document.body.append(probe);
			const color = getComputedStyle(probe).backgroundColor;
			probe.remove();
			return color;
		}, name);
	const theme = page.getByRole('combobox', { name: 'Theme stylesheet' });
	const menu = page.getByRole('listbox', { name: 'Theme stylesheet' });
	const saveBehavior = page.getByRole('combobox', { name: 'After saving a custom block' });
	await theme.click();
	assert.equal(await theme.getAttribute('aria-expanded'), 'true');
	await theme.click();
	assert.equal(await theme.getAttribute('aria-expanded'), 'false', 'Second click closes the menu');
	assert.equal(await menu.isVisible(), false);
	await theme.click();
	const heading = await page.locator('.theme-title strong').boundingBox();
	const trigger = await theme.boundingBox();
	assert(trigger.x > heading.x + heading.width, 'Selector is immediately after the title');
	assert(Math.abs(trigger.y + trigger.height / 2 - heading.y - heading.height / 2) < 2);
	const arrowInset = await theme.evaluate((element) => {
		return (
			element.getBoundingClientRect().right -
			element.querySelector('svg').getBoundingClientRect().right
		);
	});
	assert(arrowInset >= 12, 'Arrow has space before the right border');
	const anchored = async () => {
		await page.waitForFunction(() => {
			const control = document.querySelector('[role="combobox"][aria-label="Theme stylesheet"]');
			const menu = document.getElementById(control.getAttribute('aria-controls'));
			const a = control.getBoundingClientRect();
			const b = menu.getBoundingClientRect();
			return (
				Math.abs(a.x - b.x) < 2 &&
				(Math.abs(b.top - a.bottom - 4) < 2 || Math.abs(b.bottom - a.top + 4) < 2)
			);
		});
		const control = await theme.boundingBox();
		const popup = await menu.boundingBox();
		assert(Math.abs(control.x - popup.x) < 2, 'Menu aligns with its trigger');
		assert(
			Math.abs(popup.y - control.y - control.height - 4) < 2 ||
				Math.abs(popup.y + popup.height - control.y + 4) < 2,
			'Menu opens directly above or below its trigger'
		);
	};
	await anchored();
	assert.equal(
		await menu.evaluate((el) => getComputedStyle(el).backgroundColor),
		await token('--ui-bg-panel'),
		'Menu uses the panel background'
	);
	assert.notEqual(await menu.evaluate((el) => getComputedStyle(el).boxShadow), 'none');
	await page.getByRole('option', { name: 'Image', exact: true }).hover();
	assert.equal(
		await page
			.getByRole('option', { name: 'Image', exact: true })
			.evaluate((el) => getComputedStyle(el).backgroundColor),
		await token('--ui-bg-hover'),
		'Hovered option uses the hover background'
	);
	await page.getByRole('option', { name: 'Image', exact: true }).click();
	assert.equal(await theme.innerText(), 'Image');
	assert.equal(
		await theme.getAttribute('aria-expanded'),
		'false',
		'Choosing an option closes the menu'
	);

	// Expectations follow the menu, not a fixed list of stylesheets.
	await theme.click();
	const labels = (await menu.getByRole('option').allInnerTexts()).map((label) =>
		label.replace('✓', '').trim()
	);
	await theme.click();
	await theme.press('Home');
	await theme.press('End');
	await theme.press('ArrowUp');
	await theme.press('Enter');
	assert.equal(await theme.innerText(), labels.at(-2), 'End then ArrowUp picks the next to last');
	await theme.press('t');
	await theme.press('e');
	await theme.press('Enter');
	assert.equal(await theme.innerText(), 'Text');
	await theme.press('ArrowDown');
	await theme.press('Escape');
	assert.equal(await theme.getAttribute('aria-expanded'), 'false', 'Escape closes the menu');
	assert.equal(await theme.innerText(), 'Text');
	await theme.click();
	await theme.press('Tab');
	assert.equal(await theme.getAttribute('aria-expanded'), 'false', 'Tab closes the menu');
	await theme.click();
	await clickOutside(page);
	assert.equal(
		await theme.getAttribute('aria-expanded'),
		'false',
		'Clicking elsewhere closes the menu'
	);

	// Both controls use the same styled menu and retain their selected values.
	// The Style drawer covers the sidebar, so return to the editor first.
	await page.getByRole('button', { name: '📝 Editor', exact: true }).click();
	await saveBehavior.click();
	await page.getByRole('option', { name: 'Keep original unchanged', exact: true }).click();
	assert.equal(await saveBehavior.innerText(), 'Keep original unchanged');
	await page.getByRole('button', { name: '▶ Play', exact: true }).click();
	await page.getByRole('button', { name: '✎ Design', exact: true }).click();
	assert.equal(await saveBehavior.innerText(), 'Keep original unchanged');
	await page.getByRole('button', { name: '🖌️ Style', exact: true }).click();
	for (const width of [900, 600]) {
		await page.setViewportSize({ width, height: 900 });
		await theme.click();
		await anchored();
		await theme.press('Escape');
	}
	console.log(
		'Shared dropdown alignment, styling, keyboard controls, dismissal and responsive layout passed'
	);
}
