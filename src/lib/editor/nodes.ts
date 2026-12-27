import { Node, mergeAttributes, type EditorEvents, type Extensions } from '@tiptap/core';
import { BlockDragPreview } from './blockDragPreview';
import { BlockInteraction } from './blockInteraction';
import { BlockDragHandle } from './blockDragHandle';
import { CustomNodeProtection } from './customNodes';
import Document from '@tiptap/extension-document';
import Text from '@tiptap/extension-text';
import { flushSync, mount, unmount } from 'svelte';
import FormulaBlock from '../blocks/FormulaBlock/FormulaBlock.svelte';
import ImageBlock from '../blocks/ImageBlock.svelte';
import { blockAdded } from './blockPalette';
import { headerItemClasses } from './headerItemClasses';
import { reactiveNodeAttrs } from './reactive.svelte';
import type { Sheet } from '../formula/engine';
import CheckmarkBlock from '#lib/blocks/CheckmarkBlock.svelte';
import ElementBlock from '#lib/blocks/ElementBlock/ElementBlock.svelte';
import type { BlockPosition, ViewState } from '#lib/viewState.svelte';
import { NodeSelection } from '@tiptap/pm/state';
import type { DetailsTab } from '#lib/blocks/ElementBlock/ElementTabs.svelte';
import HeaderBlock from '#lib/blocks/HeaderBlock/HeaderBlock.svelte';

/** Storage of the `element` node: opens an element's details dialog by its id. */
type ElementStorage = {
	action: WeakMap<HTMLElement, (tab: DetailsTab) => void>;
};

declare module '@tiptap/core' {
	interface Storage {
		element: ElementStorage;
	}
}

const classes = (defaultClass: string) => ({
	class: { default: defaultClass },
	nodeId: { default: '' },
	customNode: {
		default: false,
		parseHTML: (element: HTMLElement) => element.dataset.customNode === 'true',
		renderHTML: (attrs: Record<string, unknown>) =>
			attrs.customNode ? { 'data-custom-node': 'true', 'data-custom-block-type': attrs.typeId } : {}
	}
});

/** Update only document-owned classes; ProseMirror owns selection/decorations. */
function nodeViewClasses(dom: HTMLElement): (value: unknown) => void {
	let current = new Set<string>();
	return (value) => {
		const next = new Set(
			String(value ?? '')
				.split(/\s+/)
				.filter(Boolean)
		);
		for (const name of current) if (!next.has(name)) dom.classList.remove(name);
		for (const name of next) if (!current.has(name)) dom.classList.add(name);
		current = next;
	};
}

/**
 * Creates the intentionally small sheet schema. The custom atom nodes mount Svelte 5
 * components directly, avoiding both runtime compilation and a third-party bridge.
 *
 * What is safe to add here (see the rule in nodeTypes.ts):
 * - Extensions without nodes (plugins, keymaps, commands): always.
 * - A new sheet block: add its name to SheetNodeType and allowedNodeTypes, give it an
 *   insertionSamples entry, and put `data-sheet-block="<name>"` on its root DOM
 *   element only (renderHTML root or node view `dom`), never on inner elements.
 * - Any other node, block or inline (a hard break, a mention, a list item): not
 *   without first restoring type checks in the selection and drag code that relies
 *   on the rule. scripts/test-node-type-assumptions.mjs checks all of the above.
 */
export function createSheetExtensions(fields: Sheet, viewState: ViewState): Extensions {
	const Container = Node.create({
		name: 'container',
		group: 'block',
		content: 'block+',
		defining: true,
		addAttributes: () => ({
			...classes('sheet-container'),
			typeId: { default: '' },
			instanceId: { default: '' }
		}),
		parseHTML: () => [{ tag: 'section[data-sheet-block="container"]' }],
		renderHTML: ({ HTMLAttributes }) => [
			'section',
			mergeAttributes(
				{ 'data-sheet-block': 'container', 'data-sheet-content': '' },
				HTMLAttributes
			),
			0
		]
	});

	const ElementNode = Node.create<Record<string, never>, ElementStorage>({
		name: 'element',
		group: 'block',
		content: 'block*', // may be empty: ElementBlock shows a drop placeholder
		defining: true,
		addAttributes: () => ({
			...classes('sheet-element'),
			properties: { default: [] },
			notes: { default: [] },
			/** What tapping the block does in Play mode: "properties", "notes" or "roll". */
			clickAction: { default: 'properties' },
			/** With clickAction "roll": the formula that is rolled. */
			rollField: { default: '' }
		}),
		parseHTML: () => [{ tag: 'cs-element' }],
		renderHTML: ({ HTMLAttributes }) => ['cs-element', HTMLAttributes, 0], // 0 = content hole
		addStorage() {
			return { action: new WeakMap() };
		},
		addNodeView() {
			return ({ node, getPos }) => {
				const dom = document.createElement('div');
				const contentDOM = document.createElement('div');
				contentDOM.dataset.sheetContent = '';

				const attrs = reactiveNodeAttrs({
					properties: node.attrs.properties ?? [],
					notes: node.attrs.notes ?? [],
					clickAction: String(node.attrs.clickAction ?? 'properties'),
					rollField: String(node.attrs.rollField ?? ''),
					sheet: fields,
					editor: this.editor,
					contentDOM,
					viewState,
					getPos
				});
				const updateClasses = nodeViewClasses(dom);
				updateClasses(node.attrs.class);
				dom.dataset.sheetBlock = 'element';

				const component = mount(ElementBlock, { target: dom, props: attrs });
				flushSync(); // place contentDOM before ProseMirror measures or targets it

				this.storage.action.set(dom, component.openDetails);

				return {
					dom,
					contentDOM,
					update(next) {
						if (next.type.name !== 'element') return false;
						attrs.properties = next.attrs.properties ?? [];
						attrs.notes = next.attrs.notes ?? [];
						attrs.clickAction = String(next.attrs.clickAction ?? 'properties');
						attrs.rollField = String(next.attrs.rollField ?? '');
						updateClasses(next.attrs.class);
						return true; // don't touch the children; ProseMirror diffs them itself
					},
					// Svelte re-renders the surrounding markup; tell ProseMirror to ignore those changes
					ignoreMutation(m) {
						if (m.type === 'selection') return false;
						return !contentDOM.contains(m.target);
					},
					// Only real controls in the chrome; clicks and drags must reach the editor.
					stopEvent(event) {
						const t = event.target as Element | null;
						return !contentDOM.contains(t) && !!t?.closest?.('input, button, select, textarea');
					},
					destroy() {
						void unmount(component);
					}
				};
			};
		}
	});

	const TextBlock = Node.create({
		name: 'textBlock',
		group: 'block',
		content: 'text*',
		defining: true,
		addAttributes: () => classes('sheet-text'),
		parseHTML: () => [{ tag: 'span[data-sheet-block="textBlock"]' }],
		renderHTML: ({ HTMLAttributes }) => [
			'span',
			mergeAttributes({ 'data-sheet-block': 'textBlock' }, HTMLAttributes),
			0
		]
	});

	const Formula = Node.create({
		name: 'formula',
		group: 'block',
		atom: true,
		selectable: true,
		addAttributes: () => ({
			...classes('sheet-formula'),
			field: { default: '' },
			label: { default: '' },
			showLabel: { default: false }
		}),
		parseHTML: () => [{ tag: 'cs-formula' }],
		renderHTML: ({ HTMLAttributes }) => ['cs-formula', HTMLAttributes],
		/**
		 * We want to open a formula selection modal when a formula is added to the sheet
		 */
		onTransaction(event) {
			const [valid, selection] = isValidEvent(event, this.type.name);
			if (!valid || selection.node.attrs.field != '') return;

			// Ask which formula the new block shows; keep it on confirm, remove it on cancel.
			const editor = this.editor;
			const pos = selection.from;
			viewState.formulaRequest = {
				onconfirm: (formulaId) => {
					editor.view.dispatch(editor.state.tr.setNodeAttribute(pos, 'field', formulaId));
					viewState.formulaRequest = undefined;
				},
				oncancel: () => {
					editor.view.dispatch(editor.state.tr.delete(pos, pos + selection.node.nodeSize));
					viewState.formulaRequest = undefined;
				}
			};
		},
		addNodeView() {
			return ({ node }) => {
				const dom = document.createElement('div');
				const attrs = reactiveNodeAttrs({
					field: String(node.attrs.field ?? ''),
					label: String(node.attrs.label ?? ''),
					showLabel: !!node.attrs.showLabel
				});

				const updateClasses = nodeViewClasses(dom);
				updateClasses(node.attrs.class);
				dom.dataset.sheetBlock = 'formula';
				dom.contentEditable = 'false';
				const component = mount(FormulaBlock, {
					target: dom,
					props: { attrs, sheet: fields, viewState }
				});
				return {
					dom,
					update(next) {
						if (next.type.name !== 'formula') return false;
						attrs.field = String(next.attrs.field ?? '');
						attrs.label = String(next.attrs.label ?? '');
						attrs.showLabel = !!next.attrs.showLabel;
						updateClasses(next.attrs.class);
						return true;
					},
					stopEvent(event) {
						return !!(event.target as Element | null)?.closest?.('button');
					},
					destroy() {
						void unmount(component);
					}
				};
			};
		}
	});

	const ImageNode = Node.create({
		name: 'image',
		group: 'block',
		atom: true,
		selectable: true,
		addAttributes: () => ({
			...classes('sheet-image'),
			src: { default: '' },
			alt: { default: '' }
		}),
		parseHTML: () => [{ tag: 'cs-image' }],
		renderHTML: ({ HTMLAttributes }) => ['cs-image', HTMLAttributes],
		addNodeView() {
			return ({ node }) => {
				const dom = document.createElement('div');
				const attrs = reactiveNodeAttrs({
					src: String(node.attrs.src ?? ''),
					alt: String(node.attrs.alt ?? '')
				});
				const updateClasses = nodeViewClasses(dom);
				updateClasses(node.attrs.class);
				dom.dataset.sheetBlock = 'image';
				dom.contentEditable = 'false';
				const component = mount(ImageBlock, { target: dom, props: { attrs } });
				return {
					dom,
					update(next) {
						if (next.type.name !== 'image') return false;
						attrs.src = String(next.attrs.src ?? '');
						attrs.alt = String(next.attrs.alt ?? '');
						updateClasses(next.attrs.class);
						return true;
					},
					destroy() {
						void unmount(component);
					}
				};
			};
		}
	});

	const CheckmarkNode = Node.create({
		name: 'checkmark',
		group: 'block',
		atom: true,
		selectable: true,
		addAttributes: () => ({
			...classes('sheet-checkmark'),
			field: { default: '' },
			label: { default: '' }
		}),
		parseHTML: () => [{ tag: 'cs-checkmark' }],
		renderHTML: ({ HTMLAttributes }) => ['cs-checkmark', HTMLAttributes],
		addNodeView() {
			return ({ node }) => {
				const dom = document.createElement('div');
				const attrs = reactiveNodeAttrs({
					field: String(node.attrs.field ?? ''),
					label: String(node.attrs.label ?? ''),
					sheet: fields
				});
				const updateClasses = nodeViewClasses(dom);
				updateClasses(node.attrs.class);
				dom.dataset.sheetBlock = 'checkmark';
				dom.contentEditable = 'false';
				const component = mount(CheckmarkBlock, { target: dom, props: attrs });
				return {
					dom,
					update(next) {
						if (next.type.name !== 'checkmark') return false;
						attrs.field = String(next.attrs.field ?? '');
						attrs.label = String(next.attrs.label ?? '');
						updateClasses(next.attrs.class);
						return true;
					},
					stopEvent(event) {
						if (event.type.startsWith('drag')) return false;
						return !!(event.target as Element | null)?.closest?.('input');
					},
					destroy() {
						void unmount(component);
					}
				};
			};
		}
	});

	const HeaderNode = Node.create({
		name: 'header',
		group: 'block',
		content: 'block*', // the blocks its button added
		defining: true,
		addAttributes: () => ({
			...classes('sheet-header-block'),
			title: { default: '' },
			/** What the button adds: a stock block type or a custom block's typeId. */
			outputType: { default: null as string | null },
			/** Where it adds it among the header's blocks. */
			blockPosition: { default: null as BlockPosition | null },
			/** Optional classes shown on each block the header holds; see headerItemClasses. */
			itemClass: { default: '' }
		}),
		parseHTML: () => [{ tag: 'cs-header' }],
		renderHTML: ({ HTMLAttributes }) => ['cs-header', HTMLAttributes, 0],
		addProseMirrorPlugins: () => [headerItemClasses()],
		onTransaction(event) {
			const [valid, selection] = isValidEvent(event, this.type.name);
			// Moving a configured header is a drop too.
			if (!valid || selection.node.attrs.outputType) return;

			const editor = this.editor;
			const pos = selection.from;
			viewState.headerRequest = {
				onconfirm: (title, selectedBlockType, position, itemClass) => {
					editor.view.dispatch(
						editor.state.tr
							.setNodeAttribute(pos, 'outputType', selectedBlockType)
							.setNodeAttribute(pos, 'blockPosition', position)
							.setNodeAttribute(pos, 'title', title)
							.setNodeAttribute(pos, 'itemClass', itemClass)
					);

					viewState.headerRequest = undefined;
				},
				oncancel: () => {
					editor.view.dispatch(editor.state.tr.delete(pos, pos + selection.node.nodeSize));
					viewState.headerRequest = undefined;
				}
			};
		},
		addNodeView() {
			return ({ node, getPos }) => {
				const dom = document.createElement('div');
				const contentDOM = document.createElement('div');
				contentDOM.dataset.sheetContent = '';

				const attrs = reactiveNodeAttrs({
					title: String(node.attrs.title ?? ''),
					outputType: node.attrs.outputType as string | null,
					blockPosition: node.attrs.blockPosition as BlockPosition | null,
					editor: this.editor,
					contentDOM,
					viewState,
					getPos
				});

				const updateClasses = nodeViewClasses(dom);
				updateClasses(node.attrs.class);
				dom.dataset.sheetBlock = 'header';
				const component = mount(HeaderBlock, {
					target: dom,
					props: attrs
				});
				flushSync(); // place contentDOM before ProseMirror measures or targets it
				return {
					dom,
					contentDOM,
					update(next) {
						if (next.type.name !== 'header') return false;
						attrs.title = String(next.attrs.title ?? '');
						attrs.outputType = next.attrs.outputType;
						attrs.blockPosition = next.attrs.blockPosition;

						updateClasses(next.attrs.class);
						return true;
					},
					ignoreMutation(m) {
						if (m.type === 'selection') return false;
						return !contentDOM.contains(m.target);
					},
					stopEvent(event) {
						const t = event.target as Element | null;
						return !contentDOM.contains(t) && !!t?.closest?.('button');
					},
					destroy() {
						void unmount(component);
					}
				};
			};
		}
	});

	return [
		Document,
		Text,
		Container,
		ElementNode,
		CustomNodeProtection,
		TextBlock,
		Formula,
		ImageNode,
		BlockInteraction,
		BlockDragPreview,
		CheckmarkNode,
		BlockDragHandle,
		HeaderNode
	];
}

const isValidEvent = (event: EditorEvents['transaction'], type: string) => {
	const transaction = event.transaction;
	// if the event neither drops nor adds a block, exit
	if (transaction.getMeta('uiEvent') !== 'drop' && !transaction.getMeta(blockAdded))
		return [false, null] as const;

	const { selection } = transaction;
	if (
		// if the dropped block is not a formula, or if the block already has a selected formula, exit
		!(selection instanceof NodeSelection) ||
		selection.node.type.name !== type
	)
		return [false, null] as const;

	return [true, selection] as const;
};
