<script lang="ts">
	import { onMount } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import '../styles/shared.css';
	import CustomBlockEditorModal from '../lib/custom-blocks/CustomBlockEditorModal.svelte';
	import {
		createDefinition,
		makeInstance,
		ensureNodeIds,
		prepareDocument,
		validateDefinition
	} from '../lib/custom-blocks/model';
	import type { CustomBlockDefinition, PopulatedNode } from '../lib/custom-blocks/types';
	import { synchronizeCustomNodes } from '../lib/editor/customNodes';
	import { type JSONContent } from '@tiptap/core';
	import type { Transaction } from '@tiptap/pm/state';
	import LeftSidebar from '#lib/panels/leftSidebar/leftSidebar.svelte';
	import MainPane from './components/mainPane/mainPane.svelte';
	import RightSidebar from '#lib/panels/rightSidebar/rightSidebar.svelte';
	import SidePane from './components/sidePane/sidePane.svelte';
	import type { ThemeStylesheet } from '#lib/themes/styles';
	import { ViewState, setViewState } from '#lib/viewState.svelte';
	import { setDialogHost } from '#lib/components/dialogHost';
	import Header from './components/header.svelte';
	import { createSheet, initEditor, setSheet } from '#lib/editor/editor.svelte';
	import { createWorkspace, setWorkspace } from '#lib/workspace/workspace.svelte';
	import NavTabs from './components/navigation/navTabs.svelte';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import type { ViewMode } from '#lib/types/shared.ts';
	import { goto } from '$app/navigation';
	import { initialFields, initialSettings, sampleBlocks, sampleDocument } from '../sample';

	const sheet = setSheet(createSheet(structuredClone(initialFields), { ...initialSettings }));
	// The browser scenarios read and edit formulas through this.
	if (import.meta.env.DEV) Object.assign(window, { sheet });

	const viewState = new ViewState();
	const mode = page.url.searchParams.get('mode') == 'play' ? 'play' : 'design';
	viewState.mode = mode;
	setViewState(viewState);

	// The browser scenarios open dialogs as a host such as Obsidian does.
	if (import.meta.env.DEV && page.url.searchParams.get('dialogs') === 'hosted') {
		setDialogHost((ondismiss) => {
			const target = document.createElement('div');
			target.className = 'test-dialog-host';
			target.style.cssText = 'position:fixed;inset:10% 25%;z-index:1000;display:flex';
			const dismiss = document.createElement('button');
			dismiss.textContent = 'Dismiss';
			// As a modal does: gone at once, then reported.
			const close = () => {
				if (!target.isConnected) return;
				target.remove();
				ondismiss();
			};
			dismiss.onclick = close;
			target.append(dismiss);
			document.body.append(target);
			return { target, close };
		});
	}

	let leftCollapsed = $state(false);
	/* At this width the inspector becomes a bottom drawer (see sidePane.svelte); it starts
	   closed there and closes on entering it, so it never covers the sheet unasked. */
	const compact = new MediaQuery('max-width: 1000px');
	let rightCollapsed = $state(compact.current);
	let rightDismissed = $state(false);
	$effect(() => {
		if (compact.current) rightCollapsed = true;
	});
	let editedBlock = $state<CustomBlockDefinition | null>(null);
	let editedCSS = $state<string | null>(null);
	let editedNeedsSync = $state(false);
	let definitionTrail = $state<
		{ definition: CustomBlockDefinition; css: string; needsSync: boolean }[]
	>([]);
	let pendingConversion = $state<number | null>(null);
	let pendingOriginal = $state<JSONContent | null>(null);
	let saveBehavior = $state<'ask' | 'replace' | 'keep'>('ask');
	let conversionPrompt = $state<{ pos: number; typeId: string } | null>(null);
	let rememberChoice = $state(false);
	let message = $state('');
	let activeStylesheet = $state<ThemeStylesheet>('base');
	const editor = initEditor(sheet, viewState, sampleDocument);
	const workspace = setWorkspace(
		createWorkspace(editor, sheet, (next) => (message = next), sampleBlocks)
	);
	const { library, repository, themeStore: themeStyles } = workspace;
	viewState.library = library;

	$effect(() => {
		const mapConversion = ({ transaction }: { transaction: Transaction }) => {
			if (pendingConversion !== null && transaction.docChanged) {
				pendingConversion = transaction.mapping.map(pendingConversion);
			}
		};
		editor.on('transaction', mapConversion);
		return () => {
			editor.off('transaction', mapConversion);
		};
	});

	onMount(() => {
		void workspace.init();

		return () => {
			editor.destroy();
		};
	});

	let activeTab = $state(0);

	function startNewDefinition(pos: number) {
		const node = editor.state.doc.nodeAt(pos);
		if (!node || node.type.name !== 'container' || !node.childCount) return;
		const structure = ensureNodeIds(node.toJSON() as PopulatedNode<'container'>);
		const name =
			String(structure.attrs?.class ?? '')
				.trim()
				.split(/\s+/)[0] || 'Custom block';
		try {
			definitionTrail = [];
			editedCSS = null;
			editedBlock = createDefinition(name, structure, library);
			editedNeedsSync = true;
			pendingOriginal = structure;
			pendingConversion = pos;
		} catch (error) {
			message = `Custom block creation failed: ${error instanceof Error ? error.message : String(error)}`;
		}
	}

	function conversionChoice(replace: boolean) {
		if (!conversionPrompt) return;
		if (rememberChoice) saveBehavior = replace ? 'replace' : 'keep';
		if (replace) replaceOriginal(conversionPrompt.pos, conversionPrompt.typeId);
		conversionPrompt = null;
		pendingOriginal = null;
		rememberChoice = false;
	}

	function replaceOriginal(pos: number, typeId: string) {
		const definition = library.clone(typeId)!;
		const original = editor.state.doc.nodeAt(pos)!;
		const instance = makeInstance(definition);
		const source = $state.snapshot(pendingOriginal!);
		const replacement = editor.state.schema.nodeFromJSON(
			prepareDocument({ ...source, attrs: { ...instance.attrs } }, library)
		);
		editor.view.dispatch(editor.state.tr.replaceWith(pos, pos + original.nodeSize, replacement));
	}

	async function openNestedDefinition(
		typeId: string,
		current: CustomBlockDefinition,
		draftCSS: string,
		needsSync: boolean
	) {
		const target = library.get(typeId);
		if (!target) {
			message = `Missing custom block definition: ${typeId}`;
			return;
		}
		definitionTrail = [...definitionTrail, { definition: current, css: draftCSS, needsSync }];
		editedBlock = target;
		editedCSS = null;
		editedNeedsSync = false;
	}

	function closeDefinition() {
		const previous = definitionTrail.at(-1);
		if (previous) {
			definitionTrail = definitionTrail.slice(0, -1);
			editedBlock = previous.definition;
			editedCSS = previous.css;
			editedNeedsSync = previous.needsSync;
		} else {
			editedBlock = null;
			editedCSS = null;
			editedNeedsSync = false;
			pendingConversion = null;
			pendingOriginal = null;
		}
	}

	async function saveDefinition(
		definition: CustomBlockDefinition,
		blockStyle: string,
		needsSync: boolean
	) {
		try {
			const synchronize = needsSync || !library.get(definition.typeId);
			validateDefinition(definition, library);
			await repository.save(definition);
			await repository.writeBlockCSS(definition.typeId, blockStyle);
			library.upsert(definition);
			if (synchronize) {
				// Nested instances in saved definitions follow the same structural rules as sheets.
				for (const entry of library.list()) {
					const current = library.clone(entry.typeId)!;
					const structure = prepareDocument(current.structure, library);
					if (JSON.stringify(structure) === JSON.stringify(current.structure)) continue;
					const synchronized = { ...current, structure };
					await repository.save(synchronized);
					library.upsert(synchronized);
				}
				synchronizeCustomNodes(editor, library);
			}
			// Keep the library's cascade order without rereading unchanged stylesheets.
			library.css = Object.fromEntries(
				library
					.list()
					.map(({ typeId }) => [
						typeId,
						typeId === definition.typeId ? blockStyle : library.css[typeId]
					])
			);
			if (definitionTrail.length) {
				const previous = definitionTrail.at(-1)!;
				definitionTrail = definitionTrail.slice(0, -1);
				editedBlock = previous.definition;
				editedCSS = previous.css;
				editedNeedsSync = previous.needsSync;
			} else {
				editedBlock = null;
				editedCSS = null;
				editedNeedsSync = false;
			}
			if (pendingConversion !== null && !definitionTrail.length && !editedBlock) {
				if (saveBehavior === 'ask') {
					conversionPrompt = { pos: pendingConversion, typeId: definition.typeId };
				} else if (saveBehavior === 'replace') {
					replaceOriginal(pendingConversion, definition.typeId);
				}
				pendingConversion = null;
			}
			message = `Saved custom block: ${definition.name}`;
		} catch (error) {
			message = `Save failed: ${error instanceof Error ? error.message : String(error)}`;
		}
	}

	const setViewMode = (next: ViewMode) => {
		if (viewState.mode == next) return;
		viewState.mode = next;
		void goto(resolve(`?mode=${next}`), {
			shallow: true,
			replace: true,
			state: page.state
		});
	};
</script>

<svelte:head>
	<title>Character Sheet Designer</title>
	<meta name="description" content="Character sheet WYSIWYG editor" />
</svelte:head>

<div class="workspace" class:playing={viewState.mode === 'play'}>
	<Header bind:mode={() => viewState.mode, setViewMode} />

	<div
		class="editor-layout"
		class:left-collapsed={leftCollapsed}
		class:right-collapsed={rightCollapsed}
	>
		<SidePane
			id="block-palette-pane"
			label="block palette"
			side="left"
			bind:collapsed={leftCollapsed}
		>
			<LeftSidebar
				bind:saveBehavior
				{library}
				{repository}
				onDragPaletteBlock={({ success, message: msg }) => {
					if (!success) message = msg;
				}}
				onBlockEdit={(block) => {
					editedCSS = null;
					definitionTrail = [];
					editedBlock = block;
					editedNeedsSync = false;
					pendingConversion = null;
				}}
				onBlockDelete={async ({ success, message: msg }) => {
					if (!success) message = msg;
					else await workspace.reloadBlockStyles();
				}}
			/>
		</SidePane>

		<!-- Switch tabs by scrolling, never by translating them: a transformed tab becomes the
		     containing block of position: fixed descendants, which misplaces the context menu
		     and the block drag handles. -->
		<div
			class="tab-slider"
			{@attach (slider) => slider.scrollTo({ left: activeTab * slider.clientWidth })}
		>
			<div class="tab-element" inert={activeTab !== 0}>
				<MainPane
					{library}
					{themeStyles}
					bind:activeStylesheet
					bind:message
					onSaveAsCustomBlock={startNewDefinition}
					onViewProperties={() => {
						rightCollapsed = false;
						rightDismissed = false;
					}}
				/>
			</div>
			<div class="tab-element" inert={activeTab !== 1}>
				<div class="mock_tab">Mock contents</div>
			</div>
		</div>

		<NavTabs
			bind:activeTab
			items={[
				{ pos: 1, title: 'Tab 2' },
				{ pos: 0, title: 'Tab 1' }
			]}
		/>

		<!-- Whoever shows a dialog provides all of it; see ViewState. -->
		{@render viewState.dialog?.()}

		{#if viewState.formulaRequest}
			{#await import('#lib/panels/formula/formulaSelector.svelte') then { default: FormulaSelector }}
				<FormulaSelector {editor} {...viewState.formulaRequest} />
			{/await}
		{/if}
		{#if viewState.headerRequest}
			{#await import('#lib/blocks/HeaderBlock/HeaderConfigurationDialog.svelte') then { default: HeaderConfigurator }}
				<HeaderConfigurator {...viewState.headerRequest} />
			{/await}
		{/if}

		<SidePane
			id="inspector-pane"
			label="inspector"
			side="right"
			bind:collapsed={rightCollapsed}
			bind:outsideDismissed={rightDismissed}
		>
			<RightSidebar
				onEditThemeCSS={(type) => {
					viewState.tab = 'CSS';
					activeStylesheet = type;
				}}
			/>
		</SidePane>
	</div>
</div>

{#if editedBlock}
	{#key editedBlock.typeId}
		<CustomBlockEditorModal
			initial={editedBlock}
			initialCSS={editedCSS ?? library.css[editedBlock.typeId] ?? ''}
			initialNeedsSync={editedNeedsSync}
			{library}
			onSave={saveDefinition}
			onNavigate={openNestedDefinition}
			onClose={closeDefinition}
			breadcrumbs={definitionTrail.map((frame) => frame.definition.name)}
		/>
	{/key}
{/if}
{#if conversionPrompt}
	{#await import('#lib/components/ConfirmationDialog.svelte') then { default: Dialog }}
		<Dialog
			open
			title="Custom block saved"
			buttons={[
				{ text: 'Replace original', primary: true, action: () => conversionChoice(true) },
				{ text: 'Keep original', action: () => conversionChoice(false) }
			]}
		>
			<p>Replace the original container with an instance of the new custom block?</p>
			<label>
				<input type="checkbox" bind:checked={rememberChoice} /> Remember for this session
			</label>
		</Dialog>
	{/await}
{/if}

<style>
	:global(*) {
		box-sizing: border-box;
	}
	:global(body) {
		margin: 0;
		background: var(--ui-bg);
		color: var(--ui-text);
		font-family:
			Inter,
			system-ui,
			-apple-system,
			sans-serif;
	}
	:global(input),
	:global(textarea) {
		font: inherit;
	}

	.workspace {
		display: flex;
		flex-direction: column;
		height: 100dvh;
	}

	.tab-slider {
		grid-area: 1 / 2;
		display: flex;
		min-width: 0;
		min-height: 0;
		/* Tabs sit side by side; the slider scrolls to the active one (see the markup note). */
		overflow: hidden;
		scroll-snap-type: x mandatory; /* stays on the active tab when resized */
		scroll-behavior: smooth;
		.tab-element {
			flex: 0 0 100%;
			min-width: 0;
			display: flex;
			flex-direction: column; /* lets .main-pane scroll */
			scroll-snap-align: start;
		}
	}

	.editor-layout {
		--left-pane-width: 240px;
		--right-pane-width: 230px;
		display: grid;
		flex: 1;
		grid-template-columns: var(--left-pane-width) minmax(0, 1fr) var(--right-pane-width);
		align-items: stretch;
		min-height: 0;
		overflow-x: clip;
		transition: grid-template-columns 460ms cubic-bezier(0.2, 0.7, 0.2, 1);
	}

	/* Keep the live editor and CodeMirror mounted while the workspace recedes. */
	.editor-layout.left-collapsed {
		--left-pane-width: 0px;
		--left-toggle-inset: 48px;
	}
	.editor-layout.right-collapsed {
		--right-pane-width: 0px;
		--right-toggle-inset: 48px;
	}
	.playing .editor-layout {
		--left-pane-width: 0px;
		--right-pane-width: 0px;
	}

	@media (prefers-reduced-motion: reduce) {
		.editor-layout {
			transition-duration: 0ms;
		}
		.tab-slider {
			scroll-behavior: auto;
		}
	}

	@media (max-width: 1000px) {
		.editor-layout {
			--left-pane-width: 190px;
			grid-template-columns: var(--left-pane-width) minmax(0, 1fr);
		}
		.editor-layout.right-collapsed {
			--right-toggle-inset: 0px;
		}
	}
	@media (max-width: 620px) {
		.workspace {
			height: auto;
			min-height: 100dvh;
		}
		.editor-layout {
			display: flex;
			flex-direction: column;
		}
	}
</style>
