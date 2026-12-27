/**
 * The editor schema must contain exactly `doc`, `text` and the block types below:
 * no other node type, block or inline (e.g. a hard break inside a text block).
 *
 * Several editor paths rely on this and skip checking a node's type: selecting,
 * highlighting, and dragging blocks. Before adding a node type, decide whether it
 * is a sheet block (add it here) or something else (those paths then need checks
 * again). scripts/test-node-type-assumptions.mjs fails until the decision is made.
 */
export type SheetNodeType =
	'container' | 'element' | 'textBlock' | 'formula' | 'image' | 'checkmark' | 'header';
export const allowedNodeTypes: Set<SheetNodeType> = new Set([
	'container',
	'element',
	'textBlock',
	'formula',
	'image',
	'checkmark',
	'header'
] satisfies SheetNodeType[]);

export type TreeNodeType = SheetNodeType | 'text';
export const treeNodeTypes: Set<TreeNodeType> = new Set([
	...allowedNodeTypes,
	'text'
] satisfies TreeNodeType[]);
