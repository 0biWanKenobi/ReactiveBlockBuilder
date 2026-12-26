/** Shared helpers for the browser scenarios (`scripts/test-*.mjs`). */

/**
 * Clicks a neutral spot outside the sheet, menus and panes: the top bar's corner padding,
 * which no control covers. Use it to check that clicking elsewhere dismisses something.
 */
export async function clickOutside(page) {
	await page.locator('.topbar').click({ position: { x: 4, y: 4 } });
}

/**
 * Jumps running animations and transitions to their end, instead of sleeping through them.
 * Finishing one can start another or a smooth scroll, which cannot be skipped: it repeats
 * until nothing moves.
 */
export async function settle(page) {
	await page.evaluate(async () => {
		const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
		let lastScroll = -Infinity;
		const onscroll = () => (lastScroll = performance.now());
		addEventListener('scroll', onscroll, true);
		const deadline = performance.now() + 3000;
		for (let still = 0; still < 3 && performance.now() < deadline; still++) {
			const running = document
				.getAnimations()
				.filter((animation) => animation.effect?.getComputedTiming().endTime !== Infinity);
			for (const animation of running) animation.finish();
			if (running.length || performance.now() - lastScroll < 100) still = -1;
			await frame();
		}
		removeEventListener('scroll', onscroll, true);
	});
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
