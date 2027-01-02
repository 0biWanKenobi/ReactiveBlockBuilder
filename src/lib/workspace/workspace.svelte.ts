import { createContext } from 'svelte';
import { get } from 'svelte/store';
import { CustomBlockLibrary } from '../custom-blocks/library.svelte';
import { prepareDocument } from '../custom-blocks/model';
import type { CustomBlockDefinition } from '../custom-blocks/types';
import { CustomBlockRepository } from '../custom-blocks/repository';
import { customNodeSync } from '../editor/customNodes';
import { LocalStorageAdapter } from '../storage/StorageAdapter';
import { createThemeStyleStore } from '../themes/store';
import type { Editor, JSONContent } from '@tiptap/core';
import type { Sheet } from '../formula/engine';
import { parseField } from '../formula/fieldModel';
import { getSheetSettings, parseSheetSettings } from '../formula/settings';
import { parseDocument, parseFormulas, readArchive, writeArchive } from './archive';

/** Sync state of an editable source (e.g. a JSON panel) against the live preview. */
export type DraftStatus = { draftEdited: boolean; previewChanged: boolean };

/** A source that owns a draft of preview state; registered so saves can query it. */
export type DraftProvider = {
	label: string;
	status(): DraftStatus;
	/** Applies the draft to the preview; false (after reporting why) when it cannot. */
	apply(): boolean;
};

const errorText = (error: unknown) => (error instanceof Error ? error.message : String(error));

export function createWorkspace(
	editor: Editor,
	sheet: Sheet,
	report: (message: string) => void,
	/** Custom blocks of the document the editor starts with. */
	initialBlocks: CustomBlockDefinition[] = []
) {
	const library = new CustomBlockLibrary();
	const repository = new CustomBlockRepository(new LocalStorageAdapter());
	const settings = getSheetSettings(sheet);
	const themeStore = createThemeStyleStore(repository, report);
	/** Bumped whenever the document and formulas are replaced wholesale (restore, open). */
	let revision = $state(0);
	let drafts: DraftProvider[] = [];

	/** Registers a draft source; returns the matching unregister function. */
	function registerDraft(provider: DraftProvider) {
		drafts = [...drafts, provider];
		return () => {
			drafts = drafts.filter((draft) => draft !== provider);
		};
	}

	/** Draft sources whose edits are not applied to the preview yet. */
	function unappliedDrafts() {
		return drafts
			.map((provider) => ({ provider, ...provider.status() }))
			.filter(({ draftEdited }) => draftEdited);
	}

	async function reloadBlockStyles() {
		const entries = await Promise.all(
			library
				.list()
				.map(async ({ typeId }) => [typeId, await repository.readBlockCSS(typeId)] as const)
		);
		library.css = Object.fromEntries(entries);
	}

	/** Swaps formula fields in place: formula node views reference the `sheet` proxy. */
	function applyFormulas(formulas: Sheet) {
		for (const key of Object.keys(sheet)) delete sheet[key];
		for (const [key, value] of Object.entries(formulas)) sheet[key] = parseField(key, value);
	}

	/** Replaces the whole document; needs the library loaded to expand custom blocks. */
	function applyDocument(document: JSONContent) {
		editor
			.chain()
			.command(({ tr }) => {
				// A full replacement is a validated import, not an undoable edit.
				tr.setMeta(customNodeSync, true).setMeta('addToHistory', false);
				return true;
			})
			.setContent(prepareDocument(document, library))
			.run();
	}

	async function init() {
		void themeStore.load();
		try {
			const stored = await repository.list();
			if ((await repository.readDocument()) === null) {
				// Stored, not just listed: a saved copy of the document needs them after a reload.
				for (const block of initialBlocks) {
					if (stored.some(({ typeId }) => typeId === block.typeId)) continue;
					await repository.save(block);
					stored.push(block);
				}
			}
			library.replace(stored);
			await reloadBlockStyles();
			const [formulas, document, storedSettings] = await Promise.all([
				repository.readFormulas(),
				repository.readDocument(),
				repository.readSettings()
			]);
			// Parse all before applying either, so a corrupt entry keeps the sample sheet.
			const parsed = {
				formulas: formulas === null ? null : parseFormulas(formulas),
				document: document === null ? null : parseDocument(document),
				settings: storedSettings === null ? null : parseSheetSettings(JSON.parse(storedSettings))
			};
			if (parsed.settings) Object.assign(settings, parsed.settings);
			if (parsed.formulas) applyFormulas(parsed.formulas);
			if (parsed.document) applyDocument(parsed.document);
			if (parsed.formulas || parsed.document) revision++;
		} catch (error) {
			report(`Storage initialization failed: ${errorText(error)}`);
		}
	}

	/** Persists the live document, so it is restored on the next start. */
	async function saveDocument() {
		try {
			await repository.writeDocument(JSON.stringify(editor.getJSON()));
			report('Sheet definition saved');
		} catch (error) {
			report(`Save failed: ${errorText(error)}`);
		}
	}

	/** Persists the live formula fields, so they are restored on the next start. */
	async function saveFormulas() {
		try {
			await repository.writeFormulas(JSON.stringify($state.snapshot(sheet)));
			report('Formulas saved');
		} catch (error) {
			report(`Save failed: ${errorText(error)}`);
		}
	}

	/**
	 * Persists everything on screen: document, formulas, settings and every theme draft.
	 * With `applyDrafts`, unapplied draft sources are applied first; a failed apply aborts.
	 */
	async function save({ applyDrafts = false } = {}) {
		if (applyDrafts) {
			for (const { provider } of unappliedDrafts()) if (!provider.apply()) return;
		}
		try {
			// Custom blocks need nothing here: they are stored whenever a definition is saved.
			await Promise.all([
				repository.writeDocument(JSON.stringify(editor.getJSON())),
				repository.writeFormulas(JSON.stringify($state.snapshot(sheet))),
				repository.writeSettings(JSON.stringify(settings)),
				themeStore.replace(get(themeStore).drafts)
			]);
			report('Workspace saved');
		} catch (error) {
			report(`Save failed: ${errorText(error)}`);
		}
	}

	/** Downloads everything on screen as a zip, without touching storage. */
	async function exportArchive() {
		const data = await writeArchive({
			document: editor.getJSON(),
			formulas: $state.snapshot(sheet),
			settings: $state.snapshot(settings),
			theme: get(themeStore).drafts,
			blocks: library.list().map((definition) => ({
				definition: $state.snapshot(definition),
				css: library.css[definition.typeId] ?? ''
			}))
		});
		download(data, 'sheet.zip');
	}

	/** Replaces the workspace with an archive, both in storage and in the live editor. */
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
			await repository.writeFormulas(JSON.stringify(archive.formulas));
			await repository.writeDocument(JSON.stringify(archive.document));
			await repository.writeSettings(JSON.stringify(archive.settings));

			Object.assign(settings, archive.settings);
			applyFormulas(archive.formulas);
			applyDocument(archive.document);
			revision++;

			report('Sheet opened');
		} catch (error) {
			report(`Open failed: ${errorText(error)}`);
		}
	}

	return {
		get revision() {
			return revision;
		},
		library,
		repository,
		themeStore,
		init,
		reloadBlockStyles,
		saveDocument,
		saveFormulas,
		registerDraft,
		unappliedDrafts,
		save,
		exportArchive,
		load
	};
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
