<script lang="ts">
	import '../../styles/shared.css';
	import helpIcon from '#lib/icons/help.svg';
	import { validateId } from '#lib';
	import type { CustomBlockLibrary } from '#lib/custom-blocks/library.svelte.ts';
	import { prepareDocument } from '#lib/custom-blocks/model.ts';
	import type { CustomBlockRepository } from '#lib/custom-blocks/repository.ts';
	import type { CustomBlockDefinition, TypedNode } from '#lib/custom-blocks/types.ts';
	import { endPaletteDrag, startPaletteDrag } from '#lib/editor/blockDragPreview.ts';
	import BlockPalette from '#lib/editor/BlockPalette.svelte';
	import Dropdown from '#lib/components/Dropdown.svelte';
	import type { OpResult } from '#lib/types/shared.ts';
	import { editor, sheet } from '#lib/editor/editor.svelte';
	import PopoverMenu from '#lib/components/popover/PopoverMenu.svelte';
	import Switch from '#lib/components/Switch.svelte';
	import { popoverTrigger } from '#lib/attachments/popoverTrigger.ts';

	export type EditorMode = 'design' | 'play';
	export type SaveBehavior = 'ask' | 'replace' | 'keep';

	let {
		mode,
		saveBehavior = $bindable('ask'),
		library,
		repository,
		onDragPaletteBlock,
		onBlockEdit,
		onBlockDelete
	}: {
		mode: EditorMode;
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

	let headerBlocksTitle: HTMLElement;
	let customBlocksTitle: HTMLElement;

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
		<details bind:open={ui.stockOpen}>
			<summary class="panel-heading">
				Stock
				{@render HelpIcon('stock-help', headerBlocksTitle)}
			</summary>
			<div class="section-body">
				<BlockPalette
					show="stock"
					draggable={mode === 'design'}
					onDragStart={_onDragPaletteBlock}
					onDragEnd={() => endPaletteDrag(editor.view)}
				/>
			</div>
		</details>
		<details bind:open={ui.customOpen}>
			<summary class="panel-heading">
				Custom <span class="count">{library.definitions.length}</span>
				{@render HelpIcon('custom-help', customBlocksTitle)}
			</summary>
			<div class="section-body">
				<div class="property">
					<span>After saving a custom block</span>
					<Dropdown
						label="After saving a custom block"
						bind:value={saveBehavior}
						options={[
							{ value: 'ask', label: 'Ask every time' },
							{ value: 'replace', label: 'Replace original with custom block' },
							{ value: 'keep', label: 'Keep original unchanged' }
						]}
						fullWidth
					/>
				</div>
				{#if library.definitions.length}
					<BlockPalette
						show="custom"
						customBlocks={library.definitions}
						draggable={mode === 'design'}
						onDragStart={_onDragPaletteBlock}
						onDragEnd={() => endPaletteDrag(editor.view)}
						onEdit={onBlockEdit}
						onDelete={_onBlockDelete}
					/>
				{:else}
					<p class="muted">Custom blocks you save will appear here.</p>
				{/if}
			</div>
		</details>
	</div>
	<PopoverMenu bind:to={headerBlocksTitle} ariaLabel="Help" positionAnchor="--block-palette-help">
		<p class="muted">
			Drag blocks onto the sheet, inside containers or between blocks.<br />Use the canvas gutters
			for top-level placement.
		</p>
	</PopoverMenu>
	<PopoverMenu
		bind:to={customBlocksTitle}
		ariaLabel="Help"
		positionAnchor="--customblock-palette-help"
	>
		<p class="muted">
			Right-click a container on the sheet and save it as a custom block to reuse it here.
		</p>
	</PopoverMenu>

	<div class="panel formulas" hidden={ui.tab !== 'formulas'}>
		<div class="formula-scroll">
			<p class="muted">Modify STR to watch STR_MOD, ATTACK and the stat blocks update.</p>
			<div class="field-list">
				{#each Object.keys(sheet) as id (id)}
					<label class="field-row">
						<span>{id}</span>
						<input
							aria-label={`Formula for ${id}`}
							spellcheck="false"
							bind:value={sheet[id].formula}
						/>
					</label>
				{/each}
			</div>
		</div>
		<form
			class="new-field"
			onsubmit={(event) => {
				event.preventDefault();
				addField();
			}}
		>
			<input aria-label="New field identifier" placeholder="NAME" bind:value={newField} />
			<input aria-label="New field formula" placeholder="Formula" bind:value={newExpression} />
			<button class="primary" type="submit">+ Add Formula</button>
			{#if fieldError}<p class="error">{fieldError}</p>{/if}
		</form>
	</div>
</aside>

{#snippet HelpIcon(className: string, trigger: HTMLElement)}
	<div
		class={['action-icon', className]}
		tabindex="0"
		style:mask-image={`url("${helpIcon}")`}
		role="link"
		aria-label="Help"
		onclick={(event) => event.preventDefault()}
		onkeydown={(event) => event.key === 'Enter' && event.preventDefault()}
		{@attach popoverTrigger(() => trigger)}
	></div>
{/snippet}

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

	.formula-scroll {
		flex: 1;
		min-height: 0;
		margin: 0 -16px;
		padding: 0 16px 16px;
		overflow-y: auto;
	}

	.formula-scroll .muted {
		margin-top: 0;
	}

	details {
		border-bottom: 1px solid #e8e2db;
		interpolate-size: allow-keywords;
	}

	summary {
		display: flex;
		align-items: center;
		gap: 6px;
		padding: 12px 0;
		list-style: none;
		cursor: pointer;
	}

	summary::-webkit-details-marker {
		display: none;
	}

	summary::after {
		content: '';
		width: 6px;
		height: 6px;
		margin-left: auto;
		border-right: 1.5px solid #8b8178;
		border-bottom: 1.5px solid #8b8178;
		transform: rotate(-45deg);
		transition: transform 220ms ease;
	}

	details[open] > summary::after {
		transform: rotate(45deg);
	}

	/* Animates to and from `auto` height; browsers without support snap open. */
	details::details-content {
		block-size: 0;
		overflow-y: clip;
		transition:
			block-size 220ms ease,
			content-visibility 220ms allow-discrete;
	}

	details[open]::details-content {
		block-size: auto;
	}

	.section-body {
		padding-bottom: 16px;
	}

	.section-body :global(.palette) {
		margin-top: 0;
	}

	.count {
		padding: 1px 6px;
		border-radius: 999px;
		background: #ece6de;
		color: #6d6155;
		font-size: 0.62rem;
		letter-spacing: 0;
		font-variant-numeric: tabular-nums;
	}

	@media (prefers-reduced-motion: reduce) {
		details::details-content,
		summary::after {
			transition: none;
		}
	}

	.action-icon {
		display: inline-block;
		cursor: pointer;
		&.stock-help {
			anchor-name: --block-palette-help;
		}
		&.custom-help {
			anchor-name: --customblock-palette-help;
		}
	}

	.field-list {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.field-row {
		display: grid;
		gap: 4px;
	}

	.field-row span {
		color: #746353;
		font:
			700 0.67rem ui-monospace,
			monospace;
	}

	.new-field {
		display: grid;
		gap: 8px;
		margin: 0 -16px;
		padding: 14px 16px 18px;
		border-top: 1px solid #e8e2db;
	}

	.error {
		margin: 0;
		color: #b34536;
		font-size: 0.73rem;
	}

	.field-row input,
	.new-field input {
		font:
			0.73rem ui-monospace,
			monospace;
	}
</style>
