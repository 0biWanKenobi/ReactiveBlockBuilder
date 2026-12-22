import type { SelectedBlock } from '../../routes/components/rightSidebar/types';
import type { Editor } from '@tiptap/core';
import { NodeSelection } from '@tiptap/pm/state';
import type { SheetNodeType } from './nodeTypes';

/** Shared block identity and position resolution for both editor surfaces. */
export function selectedBlock(editor: Pick<Editor, 'state'>): SelectedBlock | null {
	const selection = editor.state.selection;
	const node =
		selection instanceof NodeSelection
			? { pos: selection.from, block: selection.node }
			: selection.$from.depth > 0
				? {
						pos: selection.$from.before(selection.$from.depth),
						block: selection.$from.parent
					}
				: null;
	if (!node) return null;

	const nodeType = node.block.type.name as SheetNodeType;
	// if (!allowedNodeTypes.has(nodeType)) return null; not needed as of now
	// if selectedBlock fails, evaluate if that is the cause;

	let customParent: number | undefined;
	const resolved = editor.state.doc.resolve(node.pos);
	for (let depth = resolved.depth; depth > 0; depth--) {
		if (resolved.node(depth).attrs.customNode) {
			customParent = resolved.before(depth);
			break;
		}
	}
	return {
		pos: node.pos,
		type: nodeType,
		attrs: { ...node.block.attrs },
		customParent
	};
}

/** Update attributes without replacing the selected node or stealing input focus. */
export function updateBlockAttribute(
	editor: Editor,
	pos: number,
	attribute: string,
	value: unknown
): void {
	const node = editor.state.doc.nodeAt(pos);
	if (!node) return;
	editor.view.dispatch(editor.state.tr.setNodeAttribute(pos, attribute, value));
}
