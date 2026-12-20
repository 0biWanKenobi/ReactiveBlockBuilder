import { initialFields, sampleDocument } from '#lib/sample.ts';
import { Editor } from '@tiptap/core';
import { createContext } from 'svelte';
import { createSheetExtensions } from './nodes';
import type { Sheet } from '#lib';
import type { ViewState } from '#lib/viewState.svelte.ts';

const sheet = $state<Sheet>(structuredClone(initialFields));

const [getEditor, setSheetEditor] = createContext<Editor>();
/** Creates the editor for one sheet view; its owner destroys it on unmount. */
const initEditor = (viewState: ViewState) =>
	setSheetEditor(
		new Editor({
			// No view until the canvas mounts it: node views run flushSync, which must not
			// happen while the owning component is still initializing.
			element: null,
			editable: true,
			extensions: createSheetExtensions(sheet, viewState),
			content: sampleDocument,
			autofocus: false,
			editorProps: {
				attributes: { class: 'sheet-document', 'aria-label': 'Character sheet block editor' }
			}
		})
	);

export { getEditor, initEditor, sheet };
