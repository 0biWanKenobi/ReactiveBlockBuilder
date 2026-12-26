import { Editor, type Content } from '@tiptap/core';
import { createContext } from 'svelte';
import { createSheetExtensions } from './nodes';
import type { Sheet } from '#lib';
import type { ViewState } from '#lib/viewState.svelte';

const sheet: Sheet = $state<Sheet>({});

const initSheet = (newSheet: Sheet) => {
	for (const key of Object.keys(sheet)) delete sheet[key];
	Object.assign(sheet, newSheet);
};

const [getEditor, setSheetEditor] = createContext<Editor>();
/** Creates the editor for one sheet view; its owner destroys it on unmount. */
const createSheetEditor = (viewState: ViewState, content?: Content) =>
	new Editor({
		// No view until the canvas mounts it: node views run flushSync, which must not
		// happen while the owning component is still initializing.
		element: null,
		editable: true,
		extensions: createSheetExtensions(sheet, viewState),
		content: content,
		autofocus: false,
		editorProps: {
			attributes: { class: 'sheet-document', 'aria-label': 'Character sheet block editor' }
		}
	});

/** Creates the editor and provides it to the calling component's children. */
const initEditor = (viewState: ViewState, content?: Content) =>
	setSheetEditor(createSheetEditor(viewState, content));

export { createSheetEditor, getEditor, initEditor, initSheet, setSheetEditor, sheet };
