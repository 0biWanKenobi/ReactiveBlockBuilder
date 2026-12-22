<script lang="ts">
	import '../../../styles/shared.css';
	import { updateBlockAttribute as editAttribute, selectedBlock } from '#lib/editor/selection';
	import type { StockBlockType } from '#lib/themes/styles';
	import { isBlockDragMode } from '#lib/editor/blockInteraction';
	import { getEditor, sheet } from '#lib/editor/editor.svelte';
	import Header from './header.svelte';
	import Formula from './formula.svelte';
	import Image from './image.svelte';
	import Checkmark from './checkmark.svelte';
	import type { ElementClick, Note, Property } from '#lib/blocks/ElementBlock/ElementBlock.svelte';
	import Element from './element/element.svelte';
	import { getViewState } from '#lib/viewState.svelte.ts';
	import { createSubscriber } from 'svelte/reactivity';

	type RightSidebarProps = {
		onEditThemeCSS: (type: StockBlockType) => void;
	};

	let { onEditThemeCSS }: RightSidebarProps = $props();

	const editor = getEditor();

	const subscribe = createSubscriber((update) => {
		editor.on('transaction', update);
		return () => editor.off('transaction', update);
	});
	const selected = $derived.by(() => {
		subscribe();
		return selectedBlock(editor);
	});

	// 0 is a placeholder: only read inside {#if selected}.
	const selectedPos = $derived(selected?.pos ?? 0);
	const selectedProps = $derived((selected?.attrs.properties as Property[]) ?? []);

	const fieldId = $derived(String(selected?.attrs.field));

	const mode = $derived(getViewState().mode);

	function setBlockFormula(formulaId: string) {
		if (!sheet[formulaId]) return;
		editAttribute(editor, selectedPos, 'field', formulaId);
	}

	function removeSelected() {
		const node = editor.state.doc.nodeAt(selectedPos);
		if (!node) return;
		editor.commands.deleteRange({ from: selectedPos, to: selectedPos + node.nodeSize });
	}

	function propertyAdded(property: Property) {
		editAttribute(editor, selectedPos, 'properties', [...selectedProps, property]);
	}

	function propertyRemoved(label: string) {
		editAttribute(
			editor,
			selectedPos,
			'properties',
			selectedProps.filter((p) => p.label !== label)
		);
	}

	function propertyChanged(oldLabel: string, property: Property) {
		if (!selectedProps.length) return;

		var index = selectedProps.findIndex((p) => p.label == oldLabel);
		if (index < 0) return;

		const properties = selectedProps.toSpliced(index, 1, property);
		editAttribute(editor, selectedPos, 'properties', properties);
	}
</script>

<aside class="sidebar" inert={mode === 'play'}>
	<div class="panel-heading">Properties</div>
	{#if selected}
		{@const deleteLabel =
			selected.attrs.customNode && !isBlockDragMode(editor.state)
				? 'Delete custom block'
				: 'Delete selected block'}
		<Header {selected} {deleteLabel} {onEditThemeCSS} {removeSelected} />

		{#if !selected.attrs.customNode && selected.customParent === undefined}
			<label class="property">
				<span>CSS classes</span>
				<input
					name="Selected block CSS classes"
					aria-label="Selected block CSS classes"
					value={String(selected.attrs.class ?? '')}
					oninput={(event) =>
						editAttribute(editor, selectedPos, 'class', event.currentTarget.value)}
				/>
			</label>
		{/if}
		{#if selected.attrs.customNode}
			<p class="muted">Select inner blocks to edit their values.</p>
		{:else if selected.type === 'formula'}
			<Formula
				{fieldId}
				onFieldChange={setBlockFormula}
				label={String(selected.attrs.label ?? '')}
				showLabel={!!selected.attrs.showLabel}
				editAttribute={(...params) => editAttribute(editor, selectedPos, ...params)}
			/>
		{:else if selected.type === 'image'}
			<Image
				url={selected.attrs.src}
				imgAlt={selected.attrs.alt}
				editAttribute={(...params) => editAttribute(editor, selectedPos, ...params)}
			/>
		{:else if selected.type === 'checkmark'}
			<Checkmark
				label={selected.attrs.label}
				field={selected.attrs.field}
				editAttribute={(...params) => editAttribute(editor, selectedPos, ...params)}
			/>
		{:else if selected.type === 'textBlock'}
			<p class="muted">Edit the text directly on the canvas.</p>
		{:else if selected.type === 'element'}
			<Element
				properties={selected.attrs.properties as Property[]}
				onPropertyAdded={propertyAdded}
				onPropertyRemoved={propertyRemoved}
				onPropertyChanged={propertyChanged}
				notes={(selected.attrs.notes as Note[]) ?? []}
				onNotesChange={(notes) => editAttribute(editor, selectedPos, 'notes', notes)}
				clickAction={(selected.attrs.clickAction as ElementClick) ?? 'properties'}
				rollField={String(selected.attrs.rollField ?? '')}
				onClickChange={(action) => editAttribute(editor, selectedPos, 'clickAction', action)}
				onRollFieldChange={(id) => editAttribute(editor, selectedPos, 'rollField', id)}
			/>
		{:else}
			<p class="muted">
				The container can hold other blocks. Select its inner blocks or edit its CSS layout rules.
			</p>
		{/if}
	{:else}
		<p class="muted">Select a text, formula, image or container block to edit its properties.</p>
	{/if}
</aside>

<style>
	.sidebar :global(.property input) {
		font-size: 0.77rem;
	}
</style>
