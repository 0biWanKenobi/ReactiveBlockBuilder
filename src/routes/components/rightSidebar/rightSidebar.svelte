<script lang="ts">
	import '../../../styles/shared.css';
	import { allowedNodeTypes, type SheetNodeType } from '#lib';
	import { selectedBlock, updateBlockAttribute } from '#lib/editor/selection';
	import type { StockBlockType } from '#lib/themes/styles';
	import { isBlockDragMode } from '#lib/editor/blockInteraction';
	import { getEditor, sheet } from '#lib/editor/editor.svelte';
	import type { SelectedBlock } from './types';
	import Header from './header.svelte';
	import Formula from './formula.svelte';
	import Image from './image.svelte';
	import Checkmark from './checkmark.svelte';
	import type { ElementClick, Note, Property } from '#lib/blocks/ElementBlock/ElementBlock.svelte';
	import Element from './element/element.svelte';
	import { getViewState } from '#lib/viewState.svelte.ts';

	let {
		onEditThemeCSS
	}: {
		onEditThemeCSS: (type: StockBlockType) => void;
	} = $props();

	let selected = $state<SelectedBlock | null>(null);

	const fieldId = $derived(String(selected?.attrs.field));

	const mode = $derived(getViewState().mode);
	const editor = getEditor();

	$effect(() => {
		const synchronizeSelection = () => {
			const found = selectedBlock(editor);
			selected =
				found && allowedNodeTypes.has(found.type as SheetNodeType)
					? { ...found, type: found.type as SheetNodeType }
					: null;
		};

		synchronizeSelection();
		editor.on('transaction', synchronizeSelection);
		return () => {
			editor.off('transaction', synchronizeSelection);
		};
	});

	function editAttribute(attribute: string, value: unknown) {
		if (!selected) return;
		const node = editor.state.doc.nodeAt(selected.pos);
		if (!node || node.type.name !== selected.type) return;
		updateBlockAttribute(editor, selected.pos, attribute, value);
	}

	function setBlockFormula(formulaId: string) {
		if (!sheet[formulaId]) return;
		editAttribute('field', formulaId);
	}

	function removeSelected() {
		if (!selected) return;
		const position = selected.pos;
		const node = editor.state.doc.nodeAt(position);
		if (!node) return;
		editor.commands.deleteRange({ from: position, to: position + node.nodeSize });
		selected = null;
	}

	function propertyAdded(property: Property) {
		if (!selected) return;
		editAttribute('properties', [...((selected.attrs.properties as Property[]) ?? []), property]);
	}

	function propertyRemoved(label: string) {
		if (!selected) return;
		const properties = (selected.attrs.properties as Property[]) ?? [];
		editAttribute(
			'properties',
			properties.filter((p) => p.label !== label)
		);
	}

	function propertyChanged(oldLabel: string, property: Property) {
		if (!selected) return;
		const properties = (selected.attrs.properties as Property[]) ?? [];
		if (!properties.length) return;

		var index = properties.findIndex((p) => p.label == oldLabel);
		properties.splice(index, 1, property);
		editAttribute('properties', properties);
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
					oninput={(event) => editAttribute('class', event.currentTarget.value)}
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
				{editAttribute}
			/>
		{:else if selected.type === 'image'}
			<Image url={selected.attrs.src} imgAlt={selected.attrs.alt} {editAttribute} />
		{:else if selected.type === 'checkmark'}
			<Checkmark label={selected.attrs.label} field={selected.attrs.field} {editAttribute} />
		{:else if selected.type === 'textBlock'}
			<p class="muted">Edit the text directly on the canvas.</p>
		{:else if selected.type === 'element'}
			<Element
				properties={selected.attrs.properties as Property[]}
				onPropertyAdded={propertyAdded}
				onPropertyRemoved={propertyRemoved}
				onPropertyChanged={propertyChanged}
				notes={(selected.attrs.notes as Note[]) ?? []}
				onNotesChange={(notes) => editAttribute('notes', notes)}
				clickAction={(selected.attrs.clickAction as ElementClick) ?? 'properties'}
				rollField={String(selected.attrs.rollField ?? '')}
				onClickChange={(action) => editAttribute('clickAction', action)}
				onRollFieldChange={(id) => editAttribute('rollField', id)}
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
