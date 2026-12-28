<script lang="ts">
	import { onMount } from 'svelte';
	import type { CustomBlockLibrary } from '#lib/custom-blocks/library.svelte';
	import SourcePanels from './sourcePanels.svelte';
	import Switch from '#lib/components/Switch.svelte';
	import type { ThemeStylesheet } from '#lib/themes/styles';
	import SheetCanvas from '#lib/canvas/SheetCanvas.svelte';
	import type { ThemeStyleStore } from '#lib/themes/store';
	import { getEditor } from '#lib/editor/editor.svelte';
	import { getViewState } from '#lib/viewState.svelte';

	let {
		library,
		themeStyles,
		activeStylesheet = $bindable('base'),
		message = $bindable(''),
		onSaveAsCustomBlock,
		onViewProperties
	}: {
		library: CustomBlockLibrary;
		themeStyles: ThemeStyleStore;
		activeStylesheet: ThemeStylesheet;
		message: string;
		onSaveAsCustomBlock: (position: number) => void;
		onViewProperties: () => void;
	} = $props();

	let designTool = $state<'edit' | 'drag'>('edit');
	let styleElement = $state.raw<HTMLStyleElement | null>(null);
	const appliedThemeCSS = $derived(themeStyles.appliedCSS);
	const mode = $derived(getViewState().mode);
	const editor = getEditor();

	onMount(() => {
		const element = themeStyles.mountStyleElement();
		styleElement = element;

		return () => {
			element.remove();
			styleElement = null;
		};
	});

	$effect(() => {
		if (styleElement)
			styleElement.textContent = $appliedThemeCSS + '\n' + Object.values(library.css).join('\n');
	});

	function selectContainer() {
		const from = editor.state.selection.$from;
		for (let depth = from.depth; depth > 0; depth--) {
			if (from.node(depth).type.name === 'container') {
				editor.commands.setNodeSelection(from.before(depth));
				return;
			}
		}
		message = 'No parent container at the current cursor';
	}
</script>

<main class="main-pane" class:playing={mode === 'play'}>
	<div class="pane-title" inert={mode === 'play'}>
		<div>
			<strong>Sheet canvas</strong>
			<span>
				{mode === 'play'
					? 'Read-only layout · live formulas and rolls'
					: designTool === 'drag'
						? 'Drag blocks or their handles to move them · text editing is disabled'
						: 'Edit content directly · block dragging disabled'}
			</span>
		</div>
		{#if mode === 'design'}
			<div class="canvas-actions">
				<Switch values={['edit', 'drag']} labels={['Edit', 'Drag']} bind:active={designTool} />
				<button onclick={selectContainer}>Select parent container</button>
			</div>
		{/if}
	</div>
	<SheetCanvas {designTool} {onViewProperties} {onSaveAsCustomBlock} />
	{#if message}<div class="status" role="status" inert={mode === 'play'}>{message}</div>{/if}

	<SourcePanels
		{library}
		{themeStyles}
		bind:activeStylesheet
		onMessage={(next) => (message = next)}
	/>
</main>

<style>
	.main-pane {
		display: flex;
		flex-direction: column;
		padding: 23px;
		min-width: 0;
		min-height: 0;
		overflow-y: auto;
		overscroll-behavior-y: contain;
		transition: padding 460ms ease;
	}
	.pane-title,
	.status {
		flex-shrink: 0;
	}
	.pane-title {
		padding-inline: var(--left-toggle-inset, 0px) var(--right-toggle-inset, 0px);
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 12px;
		margin-bottom: 15px;
		max-height: 180px;
		overflow: hidden;
		transition:
			padding 460ms ease,
			opacity 200ms ease,
			max-height 460ms ease,
			margin-bottom 460ms ease,
			visibility 0s linear 460ms;
	}
	.pane-title strong {
		display: block;
		font-size: var(--ui-font-size-m);
	}
	.pane-title span {
		display: block;
		color: var(--ui-text-faint);
		font-size: var(--ui-font-size-s);
		margin-top: 4px;
	}
	.canvas-actions {
		display: flex;
		align-items: center;
		gap: 8px;
		flex-wrap: wrap;
		justify-content: flex-end;
	}
	.status {
		font-size: var(--ui-font-size-s);
		color: var(--ui-text-accent);
		margin: 12px 0;
		min-height: 18px;
		max-height: 80px;
		transition:
			max-height 460ms ease,
			min-height 460ms ease,
			margin 460ms ease,
			opacity 200ms ease,
			visibility 0s linear 460ms;
	}

	.main-pane.playing {
		padding: clamp(20px, 4vw, 56px);
	}
	.playing .pane-title,
	.playing .status {
		opacity: 0;
		visibility: hidden;
		pointer-events: none;
	}
	.playing .pane-title {
		max-height: 0;
		margin-bottom: 0;
	}
	.playing .status {
		max-height: 0;
		min-height: 0;
		margin: 0;
		overflow: hidden;
	}
	@media (prefers-reduced-motion: reduce) {
		.main-pane,
		.pane-title,
		.status {
			transition: none;
		}
	}

	@media (max-width: 620px) {
		.main-pane {
			width: 100%;
			overflow: visible;
		}
		/* Play mode on mobile: the sheet takes the whole width, unframed. */
		.main-pane.playing {
			padding: 0;
		}
	}
</style>
