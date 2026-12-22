import assert from 'node:assert/strict';

/**
 * Several editor paths skip a sheet-type check because, with the current schema, only
 * sheet blocks can reach them (selection.ts selectedBlock, blockInteraction.ts
 * blockBoundary and the selection decoration, blockDragPreview.ts drag source and drop).
 * These scenarios pin the assumptions against the real schema, so changing it (a new node
 * type, a new node view, a new palette entry) fails here instead of in those paths.
 */

/** Loads app modules through the URLs the app used, so classes stay identical. */
function installLoader() {
	globalThis.appModule = async (part) => {
		const url = performance
			.getEntriesByType('resource')
			.map((entry) => entry.name)
			.find((name) => name.includes(part));
		if (!url) throw new Error(`The app did not load ${part}`);
		return import(url);
	};
	/** Every sheet type, nested both ways, plus a custom block instance. */
	globalThis.assumptionDocument = (samples) => {
		const all = Object.values(samples);
		return {
			type: 'doc',
			content: [
				...all,
				{ type: 'container', content: all },
				{
					type: 'element',
					attrs: { properties: [] },
					content: [{ type: 'textBlock', content: [{ type: 'text', text: 'In element' }] }]
				},
				{
					type: 'container',
					attrs: { customNode: true, typeId: 'assumption', instanceId: 'assumption-1' },
					content: [{ type: 'textBlock', content: [{ type: 'text', text: 'In custom' }] }]
				}
			]
		};
	};
}

async function openApp(page) {
	await page.addInitScript(installLoader);
	await page.goto('/', { waitUntil: 'networkidle' });
	await page.locator('.main-pane .sheet-document').waitFor({ state: 'visible' });
}

/** Runs `body` in the page with the real editor and the modules the checks need. */
async function inApp(page, body) {
	await openApp(page);
	const failures = await page.evaluate(async (source) => {
		const editor = document.querySelector('.main-pane .sheet-document').editor;
		const modules = {
			state: await appModule('/@tiptap_pm_state.js'),
			nodeTypes: await appModule('/src/lib/editor/nodeTypes.ts'),
			nodes: await appModule('/src/lib/editor/nodes.ts'),
			selection: await appModule('/src/lib/editor/selection.ts'),
			interaction: await appModule('/src/lib/editor/blockInteraction.ts'),
			model: await appModule('/src/lib/custom-blocks/model.ts')
		};
		const failures = [];
		const fail = (message) => failures.push(message);
		await eval(`(${source})`)({ editor, schema: editor.schema, ...modules, fail });
		return failures;
	}, body.toString());
	assert.deepEqual(failures, []);
}

export async function testNodeTypeSetsMatchSchema(page) {
	await inApp(page, ({ schema, nodeTypes, fail }) => {
		const names = Object.keys(schema.nodes).sort();
		const expected = ['doc', 'text', ...nodeTypes.allowedNodeTypes].sort();
		if (JSON.stringify(names) !== JSON.stringify(expected))
			fail(`schema nodes ${names} differ from doc, text + allowedNodeTypes ${expected}`);
		const tree = [...nodeTypes.treeNodeTypes].sort();
		const expectedTree = ['text', ...nodeTypes.allowedNodeTypes].sort();
		if (JSON.stringify(tree) !== JSON.stringify(expectedTree))
			fail(`treeNodeTypes ${tree} differ from allowedNodeTypes + text`);
	});
}

export async function testNonSheetNodesAreUnselectableLeaves(page) {
	await inApp(page, ({ schema, state, nodeTypes, fail }) => {
		const top = schema.topNodeType;
		for (const type of Object.values(schema.nodes)) {
			if (nodeTypes.allowedNodeTypes.has(type.name)) continue;
			if (type === top) {
				// selectedBlock ignores depth 0, so the top node must never nest.
				for (const parent of Object.values(schema.nodes))
					if (parent.contentMatch.matchType(top))
						fail(`${parent.name} can contain the top node ${top.name}`);
				continue;
			}
			// Leaves never hold a caret's parent; unselectable nodes never become a NodeSelection.
			if (!type.isLeaf) fail(`non-sheet node ${type.name} can have children`);
			const node = type.isText ? schema.text('x') : type.createAndFill();
			if (node && state.NodeSelection.isSelectable(node))
				fail(`non-sheet node ${type.name} is node-selectable`);
		}
	});
}

export async function testSelectedBlockReturnsSheetTypes(page) {
	await inApp(page, ({ schema, state, nodes, nodeTypes, selection, fail }) => {
		const { EditorState, NodeSelection, TextSelection } = state;
		const doc = schema.nodeFromJSON(assumptionDocument(nodes.insertionSamples));
		let found = 0;
		const check = (chosen, label) => {
			const block = selection.selectedBlock({
				state: EditorState.create({ doc, selection: chosen })
			});
			if (!block) return;
			found++;
			const actual = doc.nodeAt(block.pos)?.type.name;
			if (!nodeTypes.allowedNodeTypes.has(block.type) || actual !== block.type)
				fail(`${label}: selectedBlock gave ${block.type} at ${block.pos}, node is ${actual}`);
		};
		for (let pos = 0; pos <= doc.content.size; pos++)
			if (doc.resolve(pos).parent.inlineContent)
				check(TextSelection.create(doc, pos), `caret at ${pos}`);
		doc.descendants((node, pos) => {
			if (NodeSelection.isSelectable(node))
				check(NodeSelection.create(doc, pos), `${node.type.name} node selection at ${pos}`);
		});
		if (!found) fail('no selection produced a block');
	});
}

export async function testSheetBlockMarkersSitOnBlockRoots(page) {
	await inApp(page, async ({ editor, nodes, nodeTypes, interaction, fail }) => {
		const original = editor.getJSON();
		try {
			editor.commands.setContent(assumptionDocument(nodes.insertionSamples));
			await new Promise(requestAnimationFrame);
			const { view } = editor;
			const markers = [...view.dom.querySelectorAll('[data-sheet-block]')];
			for (const element of markers) {
				const boundary = interaction.blockBoundary(view, element);
				const actual = boundary && view.state.doc.nodeAt(boundary.from)?.type.name;
				if (actual !== element.dataset.sheetBlock)
					fail(`[data-sheet-block="${element.dataset.sheetBlock}"] maps to ${actual}`);
			}
			let blocks = 0;
			view.state.doc.descendants((node) => {
				if (nodeTypes.allowedNodeTypes.has(node.type.name)) blocks++;
			});
			if (markers.length !== blocks) fail(`${markers.length} markers for ${blocks} sheet blocks`);
		} finally {
			editor.commands.setContent(original);
		}
	});
}

export async function testPaletteBlocksAreSheetTypes(page) {
	await inApp(page, ({ schema, nodes, nodeTypes, model, fail }) => {
		const check = (json, label) => {
			const node = schema.nodeFromJSON(json);
			node.check();
			if (!nodeTypes.allowedNodeTypes.has(node.type.name))
				fail(`${label} inserts a ${node.type.name}`);
		};
		const definitions = [];
		const library = {
			get: (id) => definitions.find((d) => d.typeId === id),
			list: () => definitions
		};
		for (const [key, sample] of Object.entries(nodes.insertionSamples)) {
			if (sample.type !== key) fail(`palette entry ${key} inserts a ${sample.type}`);
			check(model.prepareDocument(structuredClone(sample), library), `palette entry ${key}`);
		}
		const structure = {
			type: 'container',
			attrs: { class: 'root' },
			content: Object.values(nodes.insertionSamples).map((s) => structuredClone(s))
		};
		definitions.push(model.createDefinition('Assumption', structure, library));
		check(
			model.prepareDocument(model.makeInstance(definitions[0]), library),
			'custom palette entry'
		);
	});
}

export async function testBlockDragSlicesHoldOneSheetBlock(page) {
	await inApp(page, ({ schema, state, nodes, nodeTypes, fail }) => {
		const doc = schema.nodeFromJSON(assumptionDocument(nodes.insertionSamples));
		doc.descendants((node, pos) => {
			if (!state.NodeSelection.isSelectable(node)) return;
			const slice = state.NodeSelection.create(doc, pos).content();
			const child = slice.content.firstChild;
			if (
				slice.openStart !== 0 ||
				slice.openEnd !== 0 ||
				slice.content.childCount !== 1 ||
				!nodeTypes.allowedNodeTypes.has(child?.type.name)
			)
				fail(
					`dragging ${node.type.name} at ${pos} gives open ${slice.openStart}/${slice.openEnd}, ` +
						`${slice.content.childCount} children, first ${child?.type.name}`
				);
		});
	});
}
