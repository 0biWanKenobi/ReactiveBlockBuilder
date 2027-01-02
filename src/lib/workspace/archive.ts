import type { JSONContent } from '@tiptap/core';
import type { CustomBlockDefinition } from '../custom-blocks/types';
import { validateDefinition } from '../custom-blocks/model';
import type { Sheet } from '../formula/engine';
import { parseSheet } from '../formula/fieldModel';
import { parseSheetSettings, type SheetSettings } from '../formula/settings';
import {
	defaultThemeStylesheets,
	themeStylesheetIds,
	type ThemeStylesheet,
	type ThemeStylesheets
} from '../themes/styles';

/** Everything a saved sheet archive contains, in library (cascade) order for blocks. */
export type WorkspaceArchive = {
	document: JSONContent;
	formulas: Sheet;
	settings: SheetSettings;
	theme: ThemeStylesheets;
	blocks: { definition: CustomBlockDefinition; css: string }[];
};

const BLOCK_ENTRY = /^blocks\/(.+)\.(json|css)$/;
const THEME_ENTRY = /^theme\/(.+)\.css$/;

export async function writeArchive(archive: WorkspaceArchive): Promise<Uint8Array> {
	const { default: JSZip } = await import('jszip');
	const zip = new JSZip();
	zip
		.file('document.json', JSON.stringify(archive.document))
		.file('formulas.json', JSON.stringify(archive.formulas))
		.file('settings.json', JSON.stringify(archive.settings));
	for (const section of themeStylesheetIds) {
		zip.file(`theme/${section}.css`, archive.theme[section]);
	}
	for (const { definition, css } of archive.blocks) {
		zip.file(`blocks/${definition.typeId}.json`, JSON.stringify(definition));
		zip.file(`blocks/${definition.typeId}.css`, css);
	}
	return zip.generateAsync({ type: 'uint8array' });
}

/** Parses a serialized sheet document (as saved in archives and storage). */
export function parseDocument(json: string): JSONContent {
	const document = JSON.parse(json) as JSONContent;
	if (document?.type !== 'doc') throw new Error('document.json is not a sheet document');
	return document;
}

/** Parses serialized formula fields (as saved in archives and storage). */
export function parseFormulas(json: string): Sheet {
	const formulas: unknown = JSON.parse(json);
	if (!formulas || typeof formulas !== 'object' || Array.isArray(formulas)) {
		throw new Error('formulas.json must be an object');
	}
	return parseSheet(formulas);
}

/** Parses and fully validates an archive; throws before anything can be applied. */
export async function readArchive(
	data: Blob | ArrayBuffer | Uint8Array
): Promise<WorkspaceArchive> {
	const { default: JSZip } = await import('jszip');
	const zip = await new JSZip().loadAsync(data);
	const read = async (path: string) => {
		const entry = zip.file(path);
		if (!entry) throw new Error(`Missing ${path}`);
		return entry.async('string');
	};

	const document = parseDocument(await read('document.json'));
	const formulas = parseFormulas(await read('formulas.json'));
	const settings = parseSheetSettings(JSON.parse(await read('settings.json')));

	const theme = { ...defaultThemeStylesheets };
	// Entries are listed in write order, which is the library's cascade order.
	const typeIds: string[] = [];
	for (const name of Object.keys(zip.files)) {
		const section = name.match(THEME_ENTRY)?.[1];
		if (section && themeStylesheetIds.includes(section as ThemeStylesheet)) {
			theme[section as ThemeStylesheet] = await read(name);
		}
		const typeId = name.match(BLOCK_ENTRY)?.[1];
		if (typeId && !typeIds.includes(typeId)) typeIds.push(typeId);
	}

	const blocks = await Promise.all(
		typeIds.map(async (typeId) => {
			const definition = JSON.parse(await read(`blocks/${typeId}.json`)) as CustomBlockDefinition;
			if (definition.typeId !== typeId) {
				throw new Error(`blocks/${typeId}.json declares typeId ${definition.typeId}`);
			}
			const css = zip.file(`blocks/${typeId}.css`) ? await read(`blocks/${typeId}.css`) : '';
			return { definition, css };
		})
	);
	const byId = new Map(blocks.map((block) => [block.definition.typeId, block.definition]));
	const library = { get: (id: string) => byId.get(id), list: () => [...byId.values()] };
	for (const { definition } of blocks) validateDefinition(definition, library);

	return { document, formulas, settings, theme, blocks };
}
