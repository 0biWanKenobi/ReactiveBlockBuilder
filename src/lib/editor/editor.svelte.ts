import { initialFields, sampleDocument } from '#lib/sample.ts';
import { Editor } from '@tiptap/core';
import { createContext } from 'svelte';
import { createSheetExtensions } from './nodes';
import type { Sheet } from '#lib';
import type { ViewState } from '#lib/viewState.svelte.ts';

const sheet = $state<Sheet>(structuredClone(initialFields));

/** Creates the editor for one sheet view; its owner destroys it on unmount. */
function createSheetEditor(viewState: ViewState) {
	return new Editor({
		editable: true,
		extensions: createSheetExtensions(sheet, viewState),
		content: sampleDocument,
		autofocus: false,
		editorProps: {
			attributes: { class: 'sheet-document', 'aria-label': 'Character sheet block editor' }
		}
	});
}

const [getEditor, setSheetEditor] = createContext<Editor>();
const initEditor = (viewState: ViewState) => setSheetEditor(createSheetEditor(viewState));

export { getEditor, initEditor, sheet };
