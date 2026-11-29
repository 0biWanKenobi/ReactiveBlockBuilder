import { createContext } from 'svelte';
import { get } from 'svelte/store';
import { CustomBlockLibrary } from '../custom-blocks/library.svelte';
import { prepareDocument } from '../custom-blocks/model';
import { CustomBlockRepository } from '../custom-blocks/repository';
import { customNodeSync } from '../editor/customNodes';
import { editor, sheet } from '../editor/editor.svelte';
import { LocalStorageAdapter } from '../storage/StorageAdapter';
import { createThemeStyleStore } from '../themes/store';
import { readArchive, writeArchive } from './archive';

const errorText = (error: unknown) => (error instanceof Error ? error.message : String(error));

export function createWorkspace(report: (message: string) => void) {
	const library = new CustomBlockLibrary();
	const repository = new CustomBlockRepository(new LocalStorageAdapter());
	const themeStore = createThemeStyleStore(repository, report);

	async function reloadBlockStyles() {
		const entries = await Promise.all(
			library
				.list()
				.map(async ({ typeId }) => [typeId, await repository.readBlockCSS(typeId)] as const)
		);
		library.css = Object.fromEntries(entries);
	}

	async function init() {
		void themeStore.load();
		try {
			library.replace(await repository.list());
			await reloadBlockStyles();
		} catch (error) {
			report(`Storage initialization failed: ${errorText(error)}`);
		}
	}

	async function save() {
		const data = await writeArchive({
			document: editor.getJSON(),
			formulas: $state.snapshot(sheet),
			theme: get(themeStore).drafts,
			blocks: library.list().map((definition) => ({
				definition: $state.snapshot(definition),
				css: library.css[definition.typeId] ?? ''
			}))
		});
		download(data, 'sheet.zip');
	}

	/** Replaces the whole workspace (stored and in memory) with an archive's contents. */
	async function load(file: Blob) {
		try {
			const archive = await readArchive(file);

			const incoming = archive.blocks.map(({ definition }) => definition.typeId);
			for (const { typeId } of library.list()) {
				if (!incoming.includes(typeId)) await repository.delete(typeId);
			}
			for (const { definition, css } of archive.blocks) {
				await repository.save(definition);
				await repository.writeBlockCSS(definition.typeId, css);
			}
			library.replace(archive.blocks.map(({ definition }) => definition));
			library.css = Object.fromEntries(
				archive.blocks.map(({ definition, css }) => [definition.typeId, css])
			);

			await themeStore.replace(archive.theme);

			// Preserve the reactive proxy: formula node views reference it.
			for (const key of Object.keys(sheet)) delete sheet[key];
			for (const [key, value] of Object.entries(archive.formulas)) {
				sheet[key] = { id: key, formula: value.formula };
			}

			editor
				.chain()
				.command(({ tr }) => {
					tr.setMeta(customNodeSync, true);
					return true;
				})
				.setContent(prepareDocument(archive.document, library))
				.run();

			report('Sheet opened');
		} catch (error) {
			report(`Open failed: ${errorText(error)}`);
		}
	}

	return { library, repository, themeStore, init, reloadBlockStyles, save, load };
}

function download(data: Uint8Array, filename: string): void {
	const url = URL.createObjectURL(new Blob([new Uint8Array(data)], { type: 'application/zip' }));
	const a = document.createElement('a');
	a.href = url;
	a.download = filename;
	document.body.appendChild(a);
	a.click();
	a.remove();
	setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export type Workspace = ReturnType<typeof createWorkspace>;

export const [getWorkspace, setWorkspace] = createContext<Workspace>();
