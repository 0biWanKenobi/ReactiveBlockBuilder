export type SheetNodeType =
	'container' | 'element' | 'textBlock' | 'formula' | 'image' | 'checkmark';
export const allowedNodeTypes: Set<SheetNodeType> = new Set([
	'container',
	'element',
	'textBlock',
	'formula',
	'image',
	'checkmark'
] satisfies SheetNodeType[]);

export type TreeNodeType = SheetNodeType | 'text';
export const treeNodeTypes: Set<TreeNodeType> = new Set([
	...allowedNodeTypes,
	'text'
] satisfies TreeNodeType[]);
