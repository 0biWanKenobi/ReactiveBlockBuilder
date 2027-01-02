/**
 * Which browser scenarios a change needs, for `bun run test:changed`.
 *
 * Every scenario loads the whole app, so imports cannot tell them apart: this map says
 * what each one is about. A path no rule knows runs everything, so a gap costs time,
 * never coverage.
 */

/** Scenario files (`scripts/test-<name>.mjs`) by area. One can belong to several. */
export const areas = {
	drag: ['ancestor-handles', 'container-context-menu', 'node-type-assumptions'],
	customBlocks: [
		'container-context-menu',
		'custom-blocks',
		'definition-save',
		'expanded-nodes',
		'formula-label',
		'text-spans'
	],
	formulas: [
		'dialog-host',
		'formula-dialog',
		'formula-label',
		'formula-rounding',
		'wizard-fixture'
	],
	rolls: ['click-to-roll', 'dialog-host', 'play-mode', 'roll-placement'],
	header: ['header-block', 'node-type-assumptions'],
	layout: ['dropdowns', 'play-mode', 'side-panes'],
	theme: ['dropdowns', 'source-panels', 'stock-themes', 'theme-variables']
};

const ALL = Object.keys(areas);

/** First match wins. `[]` needs no browser: docs, tooling, or logic the unit tests cover. */
const rules = [
	[/\.md$|^(docs|examples|\.github)\/|^(knip\.json|eslint\.config\.js|prettier\.config\.js)$/, []],
	[/^scripts\/(.+\.test\.ts|experiments\/.*|benchmark-.*)$/, []],

	[/^src\/lib\/formula\//, ['formulas', 'rolls']],
	[/^src\/lib\/(custom-blocks|editor\/customNodes)/, ['customBlocks', 'drag', 'theme', 'header']],
	[/^src\/lib\/(workspace|storage)\//, ['customBlocks', 'theme']],
	[/^src\/lib\/themes\//, ['theme', 'customBlocks']],

	[/^src\/lib\/blocks\/ElementBlock\/SearchField/, ['formulas', 'rolls', 'layout']],
	[/^src\/lib\/blocks\/ElementBlock\/(?!ElementBlock\.svelte)/, ['rolls', 'formulas']],
	[/^src\/lib\/blocks\/FormulaBlock\/Roll/, ['rolls', 'layout']],
	[/^src\/lib\/blocks\/HeaderBlock\//, ['header']],
	[/^src\/lib\/blocks\/(Image|Checkmark)Block/, ['theme', 'drag', 'rolls']],

	[/^src\/lib\/editor\/(blockDrag|BlockPalette)/, ['drag', 'customBlocks']],
	[/^src\/lib\/editor\/headerItemClasses/, ['header']],
	[/^src\/lib\/editor\/fieldRefs/, ['formulas', 'drag']],
	[/^src\/lib\/editor\/CodeEditor/, ['theme', 'customBlocks', 'drag', 'layout']],

	[/^src\/lib\/panels\/SheetSettings/, ['formulas']],
	[/^src\/lib\/panels\/(formula\/|leftSidebar\/formulas)/, ['formulas', 'layout']],
	[/^src\/lib\/panels\/leftSidebar\/blocks/, ['layout', 'customBlocks']],
	[/^src\/lib\/panels\/rightSidebar\/element\//, ['rolls']],
	[/^src\/lib\/panels\/rightSidebar\/formula/, ['formulas', 'rolls', 'customBlocks']],
	[/^src\/lib\/panels\/rightSidebar\/headerBlock/, ['header']],
	[/^src\/lib\/panels\/rightSidebar\/(image|checkmark)/, ['theme']],

	[/^src\/lib\/components\/(AddToggle|DeleteButton|FormulaRow)/, ['formulas', 'rolls', 'layout']],
	[/^src\/lib\/components\/Dropdown/, ['layout', 'theme', 'formulas', 'rolls']],

	[/^src\/routes\/components\/(sidePane|navigation)\//, ['layout', 'drag']],
	[/^src\/routes\/components\/mainPane\/themeCSS/, ['theme', 'customBlocks']]
];

/** The areas a changed file touches; every area when no rule knows it. */
export function areasFor(path) {
	return rules.find(([pattern]) => pattern.test(path))?.[1] ?? ALL;
}

/** Scenario names a set of changed files needs, with the files that asked for all of them. */
export function scenariosFor(paths) {
	const names = new Set();
	const everything = [];
	for (const path of paths) {
		const scenario = path.match(/^scripts\/test-(.+)\.mjs$/);
		if (scenario) {
			names.add(scenario[1]);
			continue;
		}
		const touched = areasFor(path);
		if (touched === ALL) everything.push(path);
		for (const area of touched) for (const name of areas[area]) names.add(name);
	}
	return { names: [...names].sort(), everything };
}
