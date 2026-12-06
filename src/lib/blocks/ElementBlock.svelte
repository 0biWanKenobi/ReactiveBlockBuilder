<script lang="ts">
	import Button from '#lib/components/Button.svelte';
	import type { SheetNodeType } from '#lib/editor/nodeTypes.ts';
	import type { ViewState } from '#lib/viewState.svelte.ts';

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

	$effect(() => {
		console.log('view mode is ', viewState.mode);
	});

	/** ProseMirror owns contentDOM's children; Svelte only places the element once. */
	function slot(host: HTMLElement) {
		host.appendChild(contentDOM);
		return () => contentDOM.remove();
	}
</script>

<!-- contentDOM must inherit the editor's editability: no contenteditable on its ancestors.
	Only non-document chrome (the placeholder) opts out. -->
<Button
	elemType="div"
	class="rbb-element-block"
	onclick={() => console.log('Element Block clicked', $state.snapshot(properties))}
>
	<div class="rbb-element-body" {@attach slot}></div>
	<div class="rbb-element-placeholder" contenteditable="false">
		Drag and drop content here to make it visible in the sheet
	</div>
</Button>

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
