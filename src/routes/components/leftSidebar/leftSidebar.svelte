<script lang="ts">
	import '../../../styles/shared.css';
	import { validateId } from '#lib';
	import type { CustomBlockLibrary } from '#lib/custom-blocks/library.svelte.ts';
	import { prepareDocument } from '#lib/custom-blocks/model.ts';
	import type { CustomBlockRepository } from '#lib/custom-blocks/repository.ts';
	import type { CustomBlockDefinition, TypedNode } from '#lib/custom-blocks/types.ts';
	import { endPaletteDrag, startPaletteDrag } from '#lib/editor/blockDragPreview.ts';
	import BlockPalette from '#lib/editor/BlockPalette.svelte';
	import type { OpResult } from '#lib/types/shared.ts';
	import { getEditor, sheet } from '#lib/editor/editor.svelte';
	import Switch from '#lib/components/Switch.svelte';
	import Formulas from './formulas.svelte';
	import Blocks from './blocks.svelte';
	import { getViewState } from '#lib/viewState.svelte.ts';

	export type SaveBehavior = 'ask' | 'replace' | 'keep';

	let {
		saveBehavior = $bindable('ask'),
		library,
		repository,
		onDragPaletteBlock,
		onBlockEdit,
		onBlockDelete
	}: {
		saveBehavior: SaveBehavior;
		library: CustomBlockLibrary;
		repository: CustomBlockRepository;
		onDragPaletteBlock: (res: OpResult) => void;
		onBlockEdit: (block: CustomBlockDefinition) => void;
		onBlockDelete: (res: OpResult) => Promise<void>;
	} = $props();

	let newField = $state('');
	let newExpression = $state('1');
	let fieldError = $state('');
	const mode = $derived(getViewState().mode);
	const editor = getEditor();

	type SidebarTab = 'blocks' | 'formulas';
	type SidebarUI = { tab: SidebarTab; stockOpen: boolean; customOpen: boolean };

	// Per-browser layout preference; storage may be unavailable or hold stale data.
	const UI_KEY = 'rbb:ui:left-sidebar';
	const defaultUI: SidebarUI = { tab: 'blocks', stockOpen: true, customOpen: true };

	function loadUI(): SidebarUI {
		try {
			return { ...defaultUI, ...JSON.parse(localStorage.getItem(UI_KEY) ?? '{}') };
		} catch {
			return defaultUI;
		}
	}

	let ui = $state(loadUI());

	$effect(() => {
		const json = JSON.stringify(ui);
		try {
			localStorage.setItem(UI_KEY, json);
		} catch {
			// Preferences simply stop persisting.
		}
	});

	function addField() {
		const id = newField.trim().toUpperCase();
		const invalid = validateId(id);
		if (invalid) {
			fieldError = invalid;
			return;
		}
		if (Object.hasOwn(sheet, id)) {
			fieldError = 'Field already exists';
			return;
		}
		sheet[id] = { id, formula: newExpression };
		newField = '';
		newExpression = '1';
		fieldError = '';
	}

	function _onDragPaletteBlock(event: DragEvent, block: TypedNode) {
		if (mode !== 'design') {
			event.preventDefault();
			onDragPaletteBlock({
				success: false,
				message: 'Only available in Design Mode'
			});
			return;
		}

		try {
			startPaletteDrag(editor.view, event, prepareDocument(block, library));
			onDragPaletteBlock({ success: true });
		} catch (error) {
			event.preventDefault();
			onDragPaletteBlock({
				success: false,
				message: `Cannot drag block: ${error instanceof Error ? error.message : String(error)}`
			});
		}
	}

	async function _onBlockDelete(definition: CustomBlockDefinition) {
		if (
			!window.confirm(
				`Delete "${definition.name}"? Sheets and custom blocks that reference it will fail to import.`
			)
		) {
			await onBlockDelete({ success: false, message: 'Delete canceled' });
			return;
		}
		try {
			await repository.delete(definition.typeId);
			library.remove(definition.typeId);
			await onBlockDelete({
				success: true,
				message: `Deleted custom block: ${definition.name}`
			});
		} catch (error) {
			await onBlockDelete({
				success: false,
				message: `Delete failed: ${error instanceof Error ? error.message : String(error)}`
			});
		}
	}
</script>

<aside class="sidebar" inert={mode === 'play'}>
	<Switch
		class="sidebar-tabs"
		values={['blocks', 'formulas'] as SidebarTab[]}
		labels={['Blocks', 'Formulas']}
		bind:active={ui.tab}
	/>

	<div class="panel" hidden={ui.tab !== 'blocks'}>
		<Blocks
			bind:stockOpen={ui.stockOpen}
			bind:customOpen={ui.customOpen}
			customBlockNr={library.definitions.length}
			bind:saveBehavior
		>
			{#snippet stockBlockPalette()}
				<BlockPalette
					show="stock"
					draggable={mode === 'design'}
					onDragStart={_onDragPaletteBlock}
					onDragEnd={() => endPaletteDrag(editor.view)}
				/>
			{/snippet}
			{#snippet customBlockPalette()}
				<BlockPalette
					show="custom"
					customBlocks={library.definitions}
					draggable={mode === 'design'}
					onDragStart={_onDragPaletteBlock}
					onDragEnd={() => endPaletteDrag(editor.view)}
					onEdit={onBlockEdit}
					onDelete={_onBlockDelete}
				/>
			{/snippet}
		</Blocks>
	</div>

	<div class="panel formulas" hidden={ui.tab !== 'formulas'}>
		<Formulas
			{sheet}
			bind:newFieldName={newField}
			bind:newFieldExpression={newExpression}
			{fieldError}
			onAddField={addField}
		/>
	</div>
</aside>

<style>
	.sidebar {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: 12px;
		height: 100%;
		padding-bottom: 0;
	}

	.sidebar :global(.sidebar-tabs > button) {
		flex: 1;
	}

	/* Panels scroll on their own; negative margins keep the scrollbar at the pane edge. */
	.panel {
		flex: 1;
		min-height: 0;
		margin: 0 -16px;
		padding: 0 16px;
		overflow-y: auto;
	}

	.formulas:not([hidden]) {
		display: flex;
		flex-direction: column;
		overflow: hidden;
	}
</style>
