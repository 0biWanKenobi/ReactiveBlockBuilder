<script lang="ts">
	import { makeInstance, prepareDocument } from '#lib/custom-blocks/model.ts';
	import type { TypedNode } from '#lib/custom-blocks/types.ts';
	import { blockAdded, insertionSamples } from '#lib/editor/blockPalette.ts';
	import { allowedNodeTypes, type SheetNodeType } from '#lib/editor/nodeTypes.ts';
	import type { BlockPosition, ViewState } from '#lib/viewState.svelte.ts';
	import type { Editor } from '@tiptap/core';
	import { NodeSelection } from '@tiptap/pm/state';

	type HeaderBlockProps = {
		title: string;
		/** A stock block type or a custom block's typeId. */
		outputType: string | null;
		blockPosition: BlockPosition | null;
		editor: Editor;
		contentDOM: HTMLElement;
		viewState: ViewState;
		getPos: () => number | undefined;
	};

	let {
		title,
		outputType,
		blockPosition,
		editor,
		contentDOM,
		viewState,
		getPos
	}: HeaderBlockProps = $props();

	const isStock = $derived(allowedNodeTypes.has(outputType as SheetNodeType));
	/** Undefined for stock types, and once the custom block is deleted from the library. */
	const definition = $derived(
		outputType && !isStock ? viewState.library?.get(outputType) : undefined
	);
	const addDisabled = $derived(!blockPosition || !(isStock || definition));

	/** ProseMirror owns contentDOM's children; Svelte only places the element once. */
	function slot(host: HTMLElement) {
		host.appendChild(contentDOM);
		return () => contentDOM.remove();
	}

	function newBlock(): TypedNode {
		return definition
			? prepareDocument(makeInstance($state.snapshot(definition)), viewState.library!)
			: insertionSamples[outputType as SheetNodeType];
	}

	function onAddBlockRequest(event: MouseEvent) {
		// The canvas selects whatever block is clicked: here that would be the header.
		event.stopPropagation();
		const pos = getPos();
		const header = pos === undefined ? null : editor.state.doc.nodeAt(pos);
		if (pos === undefined || !header) return;
		const at = blockPosition === 'top' ? pos + 1 : pos + header.nodeSize - 1;
		const tr = editor.state.tr.insert(at, editor.schema.nodeFromJSON(newBlock()));
		// Selected, so that a new formula block can ask which formula it shows.
		tr.setSelection(NodeSelection.create(tr.doc, at)).setMeta(blockAdded, true);
		editor.view.dispatch(tr);
	}
</script>

<!-- contentDOM must inherit the editor's editability: only the header itself opts out. -->
<div class="rbb-header">
	<div class="rbb-header-block" contenteditable="false">
		<span class="rbb-header-label">{title}</span>
		<button
			aria-label="Add block"
			class="rbb-header-add-btn rbb-dialog-button primary"
			type="button"
			disabled={addDisabled}
			onclick={onAddBlockRequest}
		>
			<svg class="rbb-header-add-icon" inline-src="plus" />
		</button>
	</div>
	<div class="rbb-header-content" {@attach slot}></div>
</div>

<style>
	/* The sheet preserves white space; flex drops the text nodes between the children. */
	.rbb-header {
		display: flex;
		flex-direction: column;
	}
</style>
