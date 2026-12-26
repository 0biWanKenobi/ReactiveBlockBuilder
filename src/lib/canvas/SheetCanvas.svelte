<script lang="ts">
	import { onMount } from 'svelte';
	import '#lib/editor/blockInteraction.css';
	import { setBlockDragMode } from '#lib/editor/blockInteraction';
	import { getEditor } from '#lib/editor/editor.svelte';
	import { getViewState } from '#lib/viewState.svelte';
	import ContextMenu from './contextMenu.svelte';

	/** The sheet itself. The host injects the theme CSS, once for all its canvases. */
	type SheetCanvasProps = {
		designTool: 'edit' | 'drag';
		onViewProperties: () => void;
		onSaveAsCustomBlock?: (position: number) => void;
	};

	let { designTool, onViewProperties, onSaveAsCustomBlock }: SheetCanvasProps = $props();

	let canvas: HTMLDivElement;
	// svelte-ignore non_reactive_update
	let contextMenu: ReturnType<typeof ContextMenu>;
	const mode = $derived(getViewState().mode);
	const editor = getEditor();

	onMount(() => {
		editor.mount(canvas);
	});

	$effect(() => {
		setBlockDragMode(editor.view, mode === 'design' && designTool === 'drag');
		editor.setEditable(mode === 'design');
	});
</script>

<div class="sheet-frame" class:playing={mode === 'play'}>
	<div
		class="sheet-content"
		role="group"
		aria-label="Sheet canvas"
		oncontextmenu={contextMenu.open}
	>
		<div bind:this={canvas}></div>
	</div>
</div>

<ContextMenu bind:this={contextMenu} {editor} {onViewProperties} {onSaveAsCustomBlock} />

<style>
	.sheet-content :global(.tiptap [data-rbb-context-hovered]) {
		outline: 2px dashed var(--ui-highlight) !important;
		outline-offset: 2px;
	}
	.sheet-frame {
		flex-shrink: 0;
		width: 100%;
		border: 1px solid var(--ui-border-control);
		border-radius: var(--ui-radius-l);
		box-shadow: 0 10px 30px color-mix(in srgb, var(--ui-shadow) 6%, transparent);
		transition: max-width 460ms cubic-bezier(0.2, 0.7, 0.2, 1);
	}
	.sheet-content {
		min-height: 310px;
	}
	.sheet-content :global(.tiptap) {
		outline: none;
		min-height: 310px;
	}
	/* Keep structural boundaries visible, without :hover styling ancestors.
     The pointer overlay alone marks the single active hover target. */
	.sheet-content :global(.tiptap section) {
		outline: 1px dotted var(--ui-border-control);
		outline-offset: 2px;
	}
	.playing .sheet-content {
		:global(.tiptap section, .tiptap [data-rbb-hovered]) {
			outline: none;
		}
	}
	.sheet-frame.playing {
		max-width: 1050px;
		margin-inline: auto;
	}
	.playing .sheet-content :global([data-rbb-selected]),
	.playing .sheet-content :global(.ProseMirror-selectednode) {
		outline: none !important;
	}

	@media (prefers-reduced-motion: reduce) {
		.sheet-frame {
			transition-duration: 0ms;
		}
	}

	/* Play mode on mobile: the sheet takes the whole width, unframed. */
	@media (max-width: 620px) {
		.sheet-frame.playing {
			border: 0;
			border-radius: 0;
			box-shadow: none;
		}
	}
</style>
