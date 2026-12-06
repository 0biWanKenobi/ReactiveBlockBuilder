<script lang="ts">
	import Button from '#lib/components/Button.svelte';
	import type { SheetNodeType } from '#lib/editor/nodeTypes.ts';
	import type { ViewState } from '#lib/viewState.svelte.ts';
	import { dialogState } from './ElementBlock.Dialog.svelte';

	export type Property = {
		label: string;
		value: string | number | boolean;
		type: SheetNodeType;
	};

	type ElementBlockProps = {
		properties: Property[];
		contentDOM: HTMLElement;
		viewState: ViewState;
	};

	let { properties, contentDOM, viewState }: ElementBlockProps = $props();

	const isPlayMode = $derived(viewState.mode == 'play');

	/** ProseMirror owns contentDOM's children; Svelte only places the element once. */
	function slot(host: HTMLElement) {
		host.appendChild(contentDOM);
		return () => contentDOM.remove();
	}

	const showDialog = (e: MouseEvent | KeyboardEvent) => {
		if (viewState.mode != 'play') return;

		// ignore clicks that come from interactive children of this block
		const t = e.target as Element;
		if (t.closest('button, input, select, textarea, a')) return;
		e.stopPropagation();

		dialogState.body = dialogContents;
		dialogState.title = 'Properties';
		dialogState.open = true;
	};
</script>

{#if isPlayMode}
	<Button elemType="div" class="rbb-element-block" onclick={showDialog}>
		{@render elementBody()}
	</Button>
{:else}
	<div class="rbb-element-block">
		{@render elementBody()}
	</div>
{/if}

{#snippet elementBody()}
	<!-- contentDOM must inherit the editor's editability: no contenteditable on its ancestors.
		Only non-document chrome (the placeholder) opts out. -->
	<div class="rbb-element-body" {@attach slot}></div>
	<div class="rbb-element-placeholder" contenteditable="false">
		Drag and drop content here to make it visible in the sheet
	</div>
{/snippet}

{#snippet dialogContents()}
	<ul>
		{#each properties as property, id (id)}
			<li>{property.label}</li>
		{/each}
	</ul>
{/snippet}

<style>
	/* Structure only; appearance lives in the theme's Element stylesheet. */
	/* Exactly one of body / placeholder is shown: the placeholder while ProseMirror has
	   rendered no child (or drop preview) into contentDOM. */
	.rbb-element-body:has(> :global([data-sheet-content]:empty)) {
		display: none;
	}
	.rbb-element-placeholder {
		display: none;
	}
	.rbb-element-body:has(> :global([data-sheet-content]:empty)) + .rbb-element-placeholder {
		display: block;
	}
</style>
