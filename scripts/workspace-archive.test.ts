import { expect, test } from 'bun:test';
import JSZip from 'jszip';
import { createDefinition } from '../src/lib/custom-blocks/model';
import type { CustomBlockDefinition, PopulatedNode } from '../src/lib/custom-blocks/types';
import { defaultThemeStylesheets } from '../src/lib/themes/styles';
import { CustomBlockRepository } from '../src/lib/custom-blocks/repository';
import { sampleDocument, initialFields, initialSettings } from '../src/sample';
import {
	parseDocument,
	parseFormulas,
	readArchive,
	writeArchive,
	type WorkspaceArchive
} from '../src/lib/workspace/archive';

const empty = { get: () => undefined, list: () => [] };
const block = (name: string): CustomBlockDefinition =>
	createDefinition(
		name,
		{
			type: 'container',
			attrs: { nodeId: 'root', class: name.toLowerCase() },
			content: [{ type: 'textBlock', attrs: { nodeId: 'label' }, content: [] }]
		} as PopulatedNode<'container'>,
		empty
	);

function archive(): WorkspaceArchive {
	return {
		document: sampleDocument,
		formulas: structuredClone(initialFields),
		settings: { rounding: 'up' },
		theme: { ...defaultThemeStylesheets, base: '.sheet-content { color: red; }' },
		// Deliberately not alphabetical: order is the CSS cascade order.
		blocks: [
			{ definition: block('Zeta'), css: '.zeta { color: blue; }' },
			{ definition: block('Alpha'), css: '' }
		]
	};
}

test('an archive round-trips every part of the workspace in cascade order', async () => {
	const original = archive();
	const restored = await readArchive(await writeArchive(original));
	expect(restored).toEqual(original);
	expect(restored.blocks.map((b) => b.definition.name)).toEqual(['Zeta', 'Alpha']);
});

test('missing theme sections fall back to their defaults', async () => {
	const zip = await JSZip.loadAsync(await writeArchive(archive()));
	zip.remove('theme/image.css');
	const restored = await readArchive(await zip.generateAsync({ type: 'uint8array' }));
	expect(restored.theme.image).toBe(defaultThemeStylesheets.image);
});

test('invalid archives are rejected before anything is applied', async () => {
	const broken = async (edit: (zip: JSZip) => void) => {
		const zip = await JSZip.loadAsync(await writeArchive(archive()));
		edit(zip);
		return readArchive(await zip.generateAsync({ type: 'uint8array' }));
	};
	await expect(broken((zip) => zip.remove('document.json'))).rejects.toThrow('document.json');
	await expect(
		broken((zip) => zip.file('formulas.json', '{"1bad":{"formula":"1"}}'))
	).rejects.toThrow('Invalid formula field');
	await expect(
		broken((zip) => zip.file('settings.json', '{"rounding":"sideways"}'))
	).rejects.toThrow('Unknown rounding: sideways');
	await expect(broken((zip) => zip.file('blocks/orphan.css', '.x {}'))).rejects.toThrow(
		'blocks/orphan.json'
	);
});

test('the sheet document and formulas persist through the repository', async () => {
	const files = new Map<string, string>();
	const repository = new CustomBlockRepository({
		read: async (path) => files.get(path) ?? null,
		write: async (path, content) => void files.set(path, content),
		delete: async (path) => void files.delete(path),
		list: async () => []
	});
	expect(await repository.readDocument()).toBeNull();
	expect(await repository.readFormulas()).toBeNull();
	expect(await repository.readSettings()).toBeNull();
	await repository.writeDocument(JSON.stringify(sampleDocument));
	await repository.writeFormulas(JSON.stringify(initialFields));
	await repository.writeSettings(JSON.stringify(initialSettings));
	expect(parseDocument((await repository.readDocument())!)).toEqual(sampleDocument);
	expect(parseFormulas((await repository.readFormulas())!)).toEqual(initialFields);
	expect(JSON.parse((await repository.readSettings())!)).toEqual(initialSettings);
});
