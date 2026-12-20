/** Shared helpers for the browser scenarios (`scripts/test-*.mjs`). */

/**
 * Clicks a neutral spot outside the sheet, menus and panes: the top bar's corner padding,
 * which no control covers. Use it to check that clicking elsewhere dismisses something.
 */
export async function clickOutside(page) {
	await page.locator('.topbar').click({ position: { x: 4, y: 4 } });
}
