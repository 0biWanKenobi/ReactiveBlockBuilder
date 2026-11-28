import { initialFields, sampleDocument } from '#lib/sample.ts';
import { Editor, type JSONContent } from '@tiptap/core';
import { createSheetExtensions } from './nodes';
import type { Sheet, ThemeStylesheet, ThemeStylesheets } from '#lib';
import type { CustomBlockLibrary } from '#lib/custom-blocks/library.svelte.ts';
import type { CustomBlockDefinition } from '#lib/custom-blocks/types.ts';
import { themeStylesheetIds } from '#lib/themes/styles.ts';

export type Blocks = {
	css: Record<string, string>;
	json: CustomBlockLibrary;
};

export type OpenedSheet = {
	document?: JSONContent;
	formulas?: Sheet;
	theme: Partial<ThemeStylesheets>;
	blocks: Record<string, { definition?: CustomBlockDefinition; css?: string }>;
};

const sheet = $state<Sheet>(structuredClone(initialFields));
// svelte-ignore state_referenced_locally
// capturing initial value is intentional
const editor = $state<Editor>(
	new Editor({
		editable: true,
		extensions: createSheetExtensions(sheet),
		content: sampleDocument,
		autofocus: false,
		editorProps: {
			attributes: { class: 'sheet-document', 'aria-label': 'Character sheet block editor' }
		}
	})
);

async function saveEditorState(themeStore: ThemeStylesheets, blocks: Blocks) {
	const { editor, sheet } = await import('#lib/editor/editor.svelte');
	const { default: JSZip } = await import('jszip');
	const themeSource = themeStore;

	const zip = new JSZip();
	zip
		.file('formulas.json', JSON.stringify(sheet))
		.file('document.json', JSON.stringify(editor.getJSON()));
	for (const cssSection in themeSource) {
		zip.file(`theme/${cssSection}.css`, themeSource[cssSection as keyof ThemeStylesheets]);
	}

	for (const def of blocks.json.list()) {
		zip.file(`blocks/${def.typeId}.json`, JSON.stringify(def));
		zip.file(`blocks/${def.typeId}.css`, blocks.css[def.typeId] ?? '');
	}

	const file = await zip.generateAsync({ type: 'uint8array' });

	downloadZip(file, 'sheet.zip');
}

function downloadZip(data: Uint8Array<ArrayBufferLike>, filename: string): void {
	const blob = new Blob([new Uint8Array(data)], {
		type: 'application/zip'
	});

	const url = URL.createObjectURL(blob);
	const a = document.createElement('a');

	a.href = url;
	a.download = filename;

	document.body.appendChild(a);
	a.click();
	a.remove();

	setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

async function loadEditorState(file: File) {
	const { default: JSZip } = await import('jszip');
	const zip = await new JSZip().loadAsync(file);

	const opened: OpenedSheet = { blocks: {}, theme: {} };

	await Promise.all(
		Object.values(zip.files)
			.filter((entry) => !entry.dir) // the "blocks/" folder is an entry too
			.map(async (entry) => {
				const content = await entry.async('string');

				const block = entry.name.match(/^blocks\/(.+)\.(json|css)$/);
				if (block) {
					const [, typeId, ext] = block;
					const slot = (opened.blocks[typeId] ??= {});
					if (ext === 'json') slot.definition = JSON.parse(content);
					else slot.css = content;
					return;
				}

				const themeSection = entry.name.match(/^theme\/(.*)\.css$/);
				if (themeSection) {
					const [, section] = themeSection;
					if (themeStylesheetIds.includes(section as ThemeStylesheet))
						opened.theme[section as ThemeStylesheet] = content;
					return;
				}

				switch (entry.name) {
					case 'document.json':
						opened.document = JSON.parse(content);
						break;
					case 'formulas.json':
						opened.formulas = JSON.parse(content);
						break;
				}
			})
	);
}

export { editor, sheet, saveEditorState, loadEditorState };
