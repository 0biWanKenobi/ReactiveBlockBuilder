<script lang="ts">
	import Button from '#lib/components/Button.svelte';
	import type { Sheet } from '#lib/formula/engine.ts';
	import type { ViewState } from '#lib/viewState.svelte.ts';
	import { dialogState } from './ElementBlock.Dialog.svelte';
	import ElementDialog from './ElementDialog.svelte';

	/** A named reference to a sheet field; the field decides its value and rollability. */
	export type Property = {
		label: string;
		field: string;
	};

	/** Free text shown in the Notes tab; titles identify notes, so they are unique. */
	export type Note = {
		title: string;
		content: string;
	};

	type ElementBlockProps = {
		properties: Property[];
		notes: Note[];
		sheet: Sheet;
		contentDOM: HTMLElement;
		viewState: ViewState;
	};

	let { properties, notes, sheet, contentDOM, viewState }: ElementBlockProps = $props();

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
		dialogState.title = 'Details';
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
	<ElementDialog {properties} {notes} {sheet} />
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
