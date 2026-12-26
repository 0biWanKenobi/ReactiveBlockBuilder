<script lang="ts">
	import { tick } from 'svelte';
	import { blockBoundary, pointerBlock, setContextBlockHover } from '#lib/editor/blockInteraction';
	import type { Editor } from '@tiptap/core';
	import PopoverMenu from '#lib/components/popover/PopoverMenu.svelte';
	import PopoverMenuItem from '#lib/components/popover/PopoverMenuItem.svelte';
	import { getViewState } from '#lib/viewState.svelte';
	import { type DetailsTab } from '#lib/blocks/ElementBlock/ElementTabs.svelte';

	type ContextMenuProps = {
		editor: Editor;
		onViewProperties: () => void;
		/** Without it, containers cannot be saved as custom blocks. */
		onSaveAsCustomBlock?: (blockId: number) => void;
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
	let element = $state<{
		element: HTMLElement;
		hasProperties: boolean;
		hasNotes: boolean;
	} | null>(null);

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
		const dom = (event.target as Element).closest<HTMLElement>('[data-sheet-block="element"]');
		const boundary = dom && blockBoundary(editor.view, dom);
		const node = boundary && editor.state.doc.nodeAt(boundary.from);
		if (!dom || !boundary || node?.type.name !== 'element') {
			closeMenu();
			return; // elsewhere the browser's own menu stays
		}
		element = {
			element: dom,
			hasProperties: (node.attrs.properties ?? []).length > 0,
			hasNotes: (node.attrs.notes ?? []).length > 0
		};
		showMenu(event, dom);
	}

	/** The element itself opens and owns its details dialog. */
	function showDetails(element: HTMLElement, tab: DetailsTab) {
		closeMenu();
		// uses the exported openDetails method from ElementBlock,
		// which is set into storage when configuring ElementNode in nodes.ts
		editor.storage.element.action.get(element)?.(tab);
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
		{#if element}
			{@const { element: node, hasProperties, hasNotes } = element}
			<PopoverMenuItem
				label="Show properties"
				disabled={!hasProperties}
				autofocus={hasProperties}
				onclick={(event) => {
					// The opening click must not immediately dismiss the details dialog.
					event.stopPropagation();
					showDetails(node, 'properties');
				}}
			/>
			<PopoverMenuItem
				label="Show notes"
				disabled={!hasNotes}
				autofocus={!hasProperties && hasNotes}
				onclick={(event) => {
					event.stopPropagation();
					showDetails(node, 'notes');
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
	{#if editorMode === 'design' && contextContainer !== null && onSaveAsCustomBlock}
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

<style>
	.context-anchor {
		position: fixed;
		anchor-name: --block-context;
		width: 0;
		height: 0;
		pointer-events: none;
	}
</style>
