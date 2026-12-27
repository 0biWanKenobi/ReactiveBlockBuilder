import type { Node } from '@tiptap/pm/model';
import { Plugin } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';

/**
 * Shows each header's `itemClass` on the blocks it holds. A decoration, not the blocks' own
 * class: it follows later edits, and custom blocks take their class from their definition.
 */
export function headerItemClasses(): Plugin {
	let decorated: Node | undefined;
	let decorations = DecorationSet.empty;
	return new Plugin({
		props: {
			decorations({ doc }) {
				// Hover and selection transactions keep the same immutable document.
				if (decorated === doc) return decorations;
				const items: Decoration[] = [];
				doc.descendants((node, pos) => {
					if (node.type.name !== 'header') return;
					const names = String(node.attrs.itemClass).split(/\s+/).filter(Boolean).join(' ');
					if (!names) return;
					node.forEach((child, offset) => {
						const from = pos + 1 + offset;
						items.push(Decoration.node(from, from + child.nodeSize, { class: names }));
					});
				});
				decorated = doc;
				decorations = DecorationSet.create(doc, items);
				return decorations;
			}
		}
	});
}
