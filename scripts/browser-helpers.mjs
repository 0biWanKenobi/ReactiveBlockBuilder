/** Shared helpers for the browser scenarios (`scripts/test-*.mjs`). */

/**
 * Clicks a neutral spot outside the sheet, menus and panes: the top bar's corner padding,
 * which no control covers. Use it to check that clicking elsewhere dismisses something.
 */
export async function clickOutside(page) {
	await page.locator('.topbar').click({ position: { x: 4, y: 4 } });
}

/**
 * Replaces the focused code editor's text with a real paste. `keyboard.insertText` types
 * instead, which takes seconds for a whole sheet's JSON.
 */
export async function pasteOver(page, text) {
	await page.keyboard.press('ControlOrMeta+A');
	await page.evaluate((value) => navigator.clipboard.writeText(value), text);
	await page.keyboard.press('ControlOrMeta+V');
}
