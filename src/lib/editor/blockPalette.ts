import type { TypedNode } from '#lib/custom-blocks/types';
import type { SheetNodeType } from './nodeTypes';

export const stock = [
	{ key: 'container', icon: '▦', title: 'Container' },
	{ key: 'textBlock', icon: '¶', title: 'Text' },
	{ key: 'formula', icon: 'ƒ', title: 'Formula' },
	{ key: 'image', icon: '▧', title: 'Image' },
	{ key: 'checkmark', icon: '☑', title: 'Checkmark' },
	{ key: 'element', icon: '⬢', title: 'Element' },
	{ key: 'header', icon: '⬒', title: 'Header' }
] as const;

/** Transaction meta: the selected node was just added by a block, not dropped by the user. */
export const blockAdded = 'rbbBlockAdded';

/** What a newly added stock block starts as. */
export const insertionSamples: Record<SheetNodeType, TypedNode> = {
	container: {
		type: 'container',
		attrs: { class: 'sheet-container' },
		content: [
			{
				type: 'textBlock',
				attrs: { class: 'sheet-text' },
				content: [{ type: 'text', text: 'New container' }]
			}
		]
	},
	element: {
		type: 'element',
		attrs: { class: 'sheet-element', properties: [] }
	},
	textBlock: {
		type: 'textBlock',
		attrs: { class: 'sheet-text' },
		content: [{ type: 'text', text: 'Edit this text' }]
	},
	formula: { type: 'formula', attrs: { class: 'sheet-formula' } },
	image: { type: 'image', attrs: { class: 'sheet-image', src: '', alt: '' } },
	checkmark: { type: 'checkmark', attrs: { class: 'sheet-checkmark', field: '', label: '' } },
	header: { type: 'header', attrs: { class: 'sheet-header-block', title: '' } }
};
