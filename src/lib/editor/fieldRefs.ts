/**
 * Blocks reference formulas by id: formula and checkmark blocks in their `field`
 * attribute, element blocks in each property's `field`.
 */
import type { Editor } from '@tiptap/core';
import type { Node } from '@tiptap/pm/model';
import { customNodeSync } from './customNodes';

type PropertyRef = { field?: unknown };

const properties = (node: Node): PropertyRef[] | null =>
	Array.isArray(node.attrs.properties) ? (node.attrs.properties as PropertyRef[]) : null;

/** How many references to the formula `id` the document holds. */
export function countFieldRefs(doc: Node, id: string): number {
	let count = 0;
	doc.descendants((node) => {
		if (node.attrs.field === id) count++;
		count += properties(node)?.filter((property) => property.field === id).length ?? 0;
	});
	return count;
}

/**
 * Points every reference to `oldId` at `newId`, as part of renaming that formula.
 * Only reference strings change, so custom block instances keep their structure; the
 * sheet rename is not undoable either, so this step stays out of the undo history.
 */
export function renameFieldRefs(editor: Editor, oldId: string, newId: string): void {
	const { tr } = editor.state;
	editor.state.doc.descendants((node, pos) => {
		let attrs: Record<string, unknown> | null = null;
		if (node.attrs.field === oldId) attrs = { ...node.attrs, field: newId };
		const list = properties(node);
		if (list?.some((property) => property.field === oldId)) {
			attrs = {
				...(attrs ?? node.attrs),
				properties: list.map((property) =>
					property.field === oldId ? { ...property, field: newId } : property
				)
			};
		}
		if (attrs) tr.setNodeMarkup(pos, undefined, attrs);
	});
	if (!tr.docChanged) return;
	editor.view.dispatch(tr.setMeta(customNodeSync, true).setMeta('addToHistory', false));
}
