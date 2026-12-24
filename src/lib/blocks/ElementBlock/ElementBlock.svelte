<script lang="ts">
	import Button from '#lib/components/Button.svelte';
	import { showDialog as showPageDialog } from '#lib/components/dialogState.svelte.ts';
	import { updateBlockAttribute } from '#lib/editor/selection.ts';
	import type { Sheet } from '#lib/formula/engine.ts';
	import { canRoll, rollField as rollSheetField } from '#lib/formula/fields.ts';
	import { resolveFormula } from '#lib/formula/resolver.ts';
	import RollPopover from '../FormulaBlock/RollPopover.svelte';
	import RollTip from '../FormulaBlock/RollTip.svelte';
	import type { ViewState } from '#lib/viewState.svelte.ts';
	import { detailsRequest, type DetailsTab } from './detailsRequest.svelte.ts';
	import ElementDialog from './ElementDialog.svelte';
	import type { Editor } from '@tiptap/core';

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

	/** What tapping the block does in Play mode. */
	export type ElementClick = 'properties' | 'notes' | 'roll' | 'nothing';

	type ElementBlockProps = {
		properties: Property[];
		notes: Note[];
		clickAction: string;
		/** With clickAction "roll": the formula that is rolled. */
		rollField: string;
		editor: Editor;
		sheet: Sheet;
		contentDOM: HTMLElement;
		viewState: ViewState;
		getPos: () => number | undefined;
	};

	let {
		properties,
		notes,
		clickAction,
		rollField,
		editor,
		sheet,
		contentDOM,
		viewState,
		getPos
	}: ElementBlockProps = $props();

	const isPlayMode = $derived(viewState.mode == 'play');
	/** A roll whose formula is missing or cannot roll falls back to the details. */
	const action = $derived<ElementClick>(
		clickAction === 'roll'
			? canRoll(sheet, rollField)
				? 'roll'
				: 'properties'
			: clickAction === 'notes' || clickAction === 'nothing'
				? clickAction
				: 'properties'
	);
	const expression = $derived.by(() => {
		const value = resolveFormula({ sheet, field: rollField }).value;
		return value?.rollable ? value.expression : rollField;
	});
	const tip = $derived(
		action === 'roll'
			? `Roll ${rollField}: ${expression}`
			: action === 'notes'
				? 'Show notes'
				: 'Show properties'
	);

	let rollOpen = $state(false);
	let block = $state<HTMLElement>();

	$effect(() => {
		if (!isPlayMode || action !== 'roll') rollOpen = false;
	});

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

		if (action === 'roll') rollOpen = !rollOpen;
		else if (action !== 'nothing') openDetails(action);
	};

	let detailsTab = $state<DetailsTab>('properties');
	let closeDetails = $state(() => {});

	function openDetails(tab: DetailsTab) {
		rollOpen = false;
		detailsTab = tab;
		closeDetails = showPageDialog(details);
	}

	/** The context menu asks by position; the block at that position answers. */
	$effect(() => {
		const request = detailsRequest.current;
		if (!request || request.pos !== getPos()) return;
		detailsRequest.current = undefined;
		openDetails(request.tab);
	});

	/** Every edit made in the details dialog lands on this block's node. */
	function update(attribute: 'properties' | 'notes', value: Property[] | Note[]) {
		const pos = getPos();
		if (pos !== undefined) updateBlockAttribute(editor, pos, attribute, value);
	}
</script>

<!-- "nothing" keeps the plain block in Play mode too: no button role, tip or pointer, while
     rollable formulas inside it still roll on their own. -->
{#if isPlayMode && action !== 'nothing'}
	<div class="anchor">
		<Button
			elemType="div"
			class="rbb-element-block"
			data-action={action}
			aria-label={tip}
			aria-expanded={action === 'roll' ? rollOpen : undefined}
			bind:to={block}
			onclick={showDialog}
		>
			{@render elementBody()}
		</Button>
		<RollTip text={tip} />
		{#if rollOpen}
			<RollPopover
				title={rollField}
				{expression}
				roll={() => rollSheetField(sheet, rollField)}
				onclose={() => (rollOpen = false)}
				ondetails={() => openDetails('properties')}
				trigger={block!}
			/>
		{/if}
	</div>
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

{#snippet details()}
	<ElementDialog
		{sheet}
		mode="play"
		{properties}
		{notes}
		tab={detailsTab}
		onpropertieschange={(next) => update('properties', next)}
		onnoteschange={(next) => update('notes', next)}
		onclose={closeDetails}
	/>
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
	.anchor {
		position: relative;
	}
</style>
