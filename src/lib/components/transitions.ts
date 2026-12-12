import { cubicIn } from 'svelte/easing';
import { prefersReducedMotion } from 'svelte/motion';
import type { TransitionConfig } from 'svelte/transition';

/**
 * Outro for a deleted list row: tints, slides right, then collapses so the rows
 * below close the gap. Pass `removed: false` (e.g. rows hidden by a filter) to skip it.
 */
export function removeRow(node: HTMLElement, { removed = true } = {}): TransitionConfig {
	if (!removed || prefersReducedMotion.current) return { duration: 0 };
	const style = getComputedStyle(node);
	const height = node.offsetHeight;
	const paddingTop = parseFloat(style.paddingTop);
	const paddingBottom = parseFloat(style.paddingBottom);
	return {
		duration: 240,
		easing: cubicIn,
		css: (t, u) =>
			`box-sizing: border-box; overflow: hidden; height: ${t * height}px;` +
			`padding-top: ${t * paddingTop}px; padding-bottom: ${t * paddingBottom}px;` +
			`opacity: ${t}; transform: translateX(${u * 16}px); background-color: var(--ui-danger-bg);`
	};
}
