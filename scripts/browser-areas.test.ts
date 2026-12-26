import { expect, test } from 'bun:test';
import { readdir } from 'node:fs/promises';
import { areas, scenariosFor } from './browser-areas.mjs';

const files = (await readdir(import.meta.dir))
	.map((file) => file.match(/^test-(.+)\.mjs$/)?.[1])
	.filter((name) => name !== undefined)
	.sort();

test('every browser scenario belongs to an area, and every area names real ones', () => {
	expect([...new Set(Object.values(areas).flat())].sort()).toEqual(files);
});

test('a change runs its own areas, and an unknown file runs everything', () => {
	expect(scenariosFor(['README.md', 'scripts/selection.test.ts']).names).toEqual([]);
	expect(scenariosFor(['scripts/test-side-panes.mjs']).names).toEqual(['side-panes']);
	expect(scenariosFor(['src/lib/panels/rightSidebar/element/rollPicker.svelte']).names).toEqual(
		[...areas.rolls].sort()
	);
	const unknown = scenariosFor(['src/lib/brand-new.ts']);
	expect(unknown.names).toEqual(files);
	expect(unknown.everything).toEqual(['src/lib/brand-new.ts']);
});
