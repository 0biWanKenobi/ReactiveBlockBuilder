<script lang="ts">
	import { tick } from 'svelte';
	import { blockBoundary, pointerBlock, setContextBlockHover } from '#lib/editor/blockInteraction';
	import type { Editor } from '@tiptap/core';
	import PopoverMenu from '#lib/components/popover/PopoverMenu.svelte';
	import PopoverMenuItem from '#lib/components/popover/PopoverMenuItem.svelte';
	import { getViewState } from '#lib/viewState.svelte.ts';
	import type { Note, Property } from '#lib/blocks/ElementBlock/ElementBlock.svelte';
	import ElementDialog from '#lib/blocks/ElementBlock/ElementDialog.svelte';
	import { dialogState } from '#lib/blocks/ElementBlock/ElementBlock.Dialog.svelte.ts';
	import { sheet } from '#lib/editor/editor.svelte';

	type ContextMenuProps = {
		editor: Editor;
		onViewProperties: () => void;
		onSaveAsCustomBlock: (blockId: number) => void;
	};

	let { editor, onViewProperties, onSaveAsCustomBlock }: ContextMenuProps = $props();

	function clearSaveTarget() {
		setContextBlockHover(editor.view, null);
	}

	function markSaveTarget() {
		setContextBlockHover(editor.view, contextContainer);
	}

	function closeMenu() {
		contextPopover?.hidePopover();
	}

	let contextPopover: HTMLDivElement;
	let contextContainer = $state<number | null>(null);
	let contextCoords = $state({ x: 0, y: 0 });
	const editorMode = $derived(getViewState().mode);
	/** Play mode: the element whose details the menu opens. */
	let playElement = $state<{ properties: Property[]; notes: Note[] } | null>(null);
	let detailsTab = $state<'properties' | 'notes'>('properties');

	function showMenu(event: MouseEvent, source: HTMLElement) {
		event.preventDefault();
		contextCoords = { x: event.clientX, y: event.clientY };
		const mode = editorMode;
		const show = async () => {
			await tick();
			if (editorMode === mode) contextPopover.showPopover({ source });
		};
		// Register before yielding so the opening right-click cannot dismiss the menu.
		if (event.buttons & 2) window.addEventListener('pointerup', show, { once: true });
		else void show();
	}

	/** Play mode: any element offers its details, whatever tapping it does. */
	function openPlay(event: MouseEvent) {
		const dom = (event.target as Element | null)?.closest<HTMLElement>(
			'[data-sheet-block="element"]'
		);
		const boundary = dom && blockBoundary(editor.view, dom);
		const node = boundary && editor.state.doc.nodeAt(boundary.from);
		if (!dom || node?.type.name !== 'element') {
			closeMenu();
			return; // elsewhere the browser's own menu stays
		}
		playElement = { properties: node.attrs.properties ?? [], notes: node.attrs.notes ?? [] };
		showMenu(event, dom);
	}

	function showDetails(tab: 'properties' | 'notes') {
		closeMenu();
		detailsTab = tab;
		dialogState.body = playDetails;
		dialogState.title = 'Details';
		dialogState.open = true;
	}

	export function open(event: MouseEvent) {
		if (editorMode === 'play') return openPlay(event);
		clearSaveTarget();
		const target = pointerBlock(editor.view, event.target);
		const boundary = target && blockBoundary(editor.view, target);
		if (!target || !boundary) {
			closeMenu();
			return;
		}
		const container = target.closest('[data-sheet-block="container"]');
		const containerBoundary =
			container && !container.closest('[data-custom-block-type]')
				? blockBoundary(editor.view, container)
				: null;
		contextContainer =
			containerBoundary && editor.state.doc.nodeAt(containerBoundary.from)?.childCount
				? containerBoundary.from
				: null;
		editor.commands.setNodeSelection(boundary.from);
		editor.view.focus();
		showMenu(event, target);
	}

	$effect(() => {
		// Each mode has its own items: switching closes whatever menu is open.
		void editorMode;
		closeMenu();
	});
</script>

<span
	class="context-anchor"
	style:left={`${contextCoords.x}px`}
	style:top={`${contextCoords.y}px`}
	aria-hidden="true"
></span>
<PopoverMenu
	bind:to={contextPopover}
	ariaLabel="Block actions"
	positionAnchor="--block-context"
	onbeforetoggle={(event) => event.newState === 'closed' && clearSaveTarget()}
>
	{#if editorMode === 'play'}
		{#if playElement}
			{@const hasProperties = playElement.properties.length > 0}
			{@const hasNotes = playElement.notes.length > 0}
			<PopoverMenuItem
				label="Show properties"
				disabled={!hasProperties}
				autofocus={hasProperties}
				onclick={(event) => {
					// The opening click must not immediately dismiss the details dialog.
					event.stopPropagation();
					showDetails('properties');
				}}
			/>
			<PopoverMenuItem
				label="Show notes"
				disabled={!hasNotes}
				autofocus={!hasProperties && hasNotes}
				onclick={(event) => {
					event.stopPropagation();
					showDetails('notes');
				}}
			/>
		{/if}
	{:else}
		<PopoverMenuItem
			label="View properties"
			autofocus
			onclick={(event) => {
				// The opening click must not immediately dismiss the properties pane.
				event.stopPropagation();
				closeMenu();
				onViewProperties();
			}}
		/>
	{/if}
	{#if editorMode === 'design' && contextContainer !== null}
		{@const container = contextContainer}
		<hr />
		<PopoverMenuItem
			label="Save as custom block"
			class="save-custom-block"
			onpointerenter={markSaveTarget}
			onfocus={markSaveTarget}
			onpointerleave={(event) => {
				if (!event.currentTarget.matches(':focus-visible')) clearSaveTarget();
			}}
			onblur={(event) => {
				if (!event.currentTarget.matches(':hover')) clearSaveTarget();
			}}
			onclick={() => {
				closeMenu();
				onSaveAsCustomBlock(container);
			}}
		/>
	{/if}
</PopoverMenu>

{#snippet playDetails()}
	{#if playElement}
		<ElementDialog
			properties={playElement.properties}
			notes={playElement.notes}
			{sheet}
			tab={detailsTab}
		/>
	{/if}
{/snippet}

<style>
	.context-anchor {
		position: fixed;
		anchor-name: --block-context;
		width: 0;
		height: 0;
		pointer-events: none;
	}
</style>
