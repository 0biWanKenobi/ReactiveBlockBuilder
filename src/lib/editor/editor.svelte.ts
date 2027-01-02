import { Editor, type Content } from '@tiptap/core';
import { createContext } from 'svelte';
import { createSheetExtensions } from './nodes';
import type { Sheet } from '#lib';
import {
	attachSheetSettings,
	defaultSheetSettings,
	type SheetSettings
} from '#lib/formula/settings';
import type { ViewState } from '#lib/viewState.svelte';

/**
 * Makes one character's formulas reactive. Editors and panels keep a reference to the
 * result, so change its entries instead of replacing it. `getSheetSettings` returns the
 * sheet's settings, reactive too.
 */
const createSheet = (
	formulas: Sheet = {},
	settings: SheetSettings = defaultSheetSettings()
): Sheet => {
	const sheet = $state(formulas);
	const sheetSettings = $state(settings);
	attachSheetSettings(sheet, sheetSettings);
	return sheet;
};

const [getSheet, setSheet] = createContext<Sheet>();
const [getEditor, setSheetEditor] = createContext<Editor>();
/** Creates the editor for one sheet view; its owner destroys it on unmount. */
const createSheetEditor = (sheet: Sheet, viewState: ViewState, content?: Content) =>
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
const initEditor = (sheet: Sheet, viewState: ViewState, content?: Content) =>
	setSheetEditor(createSheetEditor(sheet, viewState, content));

export {
	createSheet,
	createSheetEditor,
	getEditor,
	getSheet,
	initEditor,
	setSheet,
	setSheetEditor
};
