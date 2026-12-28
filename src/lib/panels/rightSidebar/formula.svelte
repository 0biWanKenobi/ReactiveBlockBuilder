<script lang="ts">
	import { prefersReducedMotion } from 'svelte/motion';
	import { fade, slide } from 'svelte/transition';
	import FormulaRow from '#lib/components/FormulaRow.svelte';
	import { getSheet } from '#lib/editor/editor.svelte';
	import FormulaDialog from '../formula/formulaDialog.svelte';

	type FormulaProps = {
		fieldId: string;
		onFieldChange: (value: string) => void;
		label: string;
		showLabel: boolean;
		editAttribute: (attribute: string, value: string | boolean) => void;
	};

	let { fieldId, onFieldChange, label, showLabel, editAttribute }: FormulaProps = $props();

	const sheet = getSheet();

	let dialogOpen = $state(false);
	let notice = $state('');
	let noticeVisible = $state(false);
	let noticeTimer: ReturnType<typeof setTimeout> | undefined;
	const duration = $derived(prefersReducedMotion.current ? 0 : 200);

	$effect(() => () => clearTimeout(noticeTimer));

	function toggleLabel() {
		const shown = !showLabel;
		editAttribute('showLabel', shown);
		notice = shown ? 'Label shown on the sheet.' : 'Label hidden on the sheet. Its text is kept.';
		noticeVisible = true;
		clearTimeout(noticeTimer);
		noticeTimer = setTimeout(() => (noticeVisible = false), 2600);
	}
</script>

<label class="property">
	<span>Formula Name</span>
	<input
		type="text"
		aria-label="Selected formula field"
		value={fieldId}
		oninput={(event) => onFieldChange(event.currentTarget.value)}
	/>
</label>

<div class="property">
	<span>Label</span>
	<div class={['label-input', { off: !showLabel }]}>
		<input
			type="text"
			aria-label="Selected formula label"
			value={label}
			disabled={!showLabel}
			oninput={(event) => editAttribute('label', event.currentTarget.value)}
		/>
		<button
			type="button"
			aria-pressed={showLabel}
			aria-label={showLabel ? 'Hide label on the sheet' : 'Show label on the sheet'}
			title={showLabel ? 'Hide label on the sheet' : 'Show label on the sheet'}
			onclick={toggleLabel}
		>
			{#if showLabel}
				<svg inline-src="eye" />
			{:else}
				<svg inline-src="eye-off" />
			{/if}
		</button>
	</div>
	<!-- TODO(Obsidian): once the app runs inside Obsidian, this inline feedback must
	     become an Obsidian toast (`new Notice(...)`) instead. -->
	{#if noticeVisible}
		<div transition:slide={{ duration }}>
			<p class="label-notice" role="status" transition:fade={{ duration }}>{notice}</p>
		</div>
	{/if}
</div>

{#if Object.hasOwn(sheet, fieldId)}
	<FormulaRow field={fieldId} onedit={() => (dialogOpen = true)} />
{:else}
	<p class="muted">No formula is named “{fieldId}”.</p>
{/if}

{#if dialogOpen}
	<FormulaDialog bind:open={dialogOpen} formulaId={fieldId} />
{/if}

<style>
	/* The label and its visibility toggle read as one control; the ring wraps both. */
	.label-input {
		display: flex;
		overflow: hidden;
		border: 1px solid var(--ui-border-control);
		border-radius: var(--ui-radius-m);
		background: var(--ui-bg-panel);
	}
	.label-input:focus-within {
		outline: 2px solid var(--ui-focus);
		outline-offset: 2px;
	}
	.label-input input {
		flex: 1;
		border: 0;
		border-radius: 0;
		background: transparent;
	}
	.label-input input:focus-visible,
	.label-input button:focus-visible {
		outline: none;
	}
	.label-input.off {
		background: var(--ui-bg-sunken);
	}
	.label-input.off input {
		color: var(--ui-text-faint);
	}
	.label-input button {
		display: grid;
		place-items: center;
		flex: none;
		width: 34px;
		padding: 0;
		border: 0;
		border-left: 1px solid var(--ui-border-control);
		border-radius: 0;
		background: transparent;
		color: var(--ui-text-accent);
	}
	.label-notice {
		margin: 0;
		font-size: var(--ui-font-size-xs);
		line-height: 1.4;
		color: var(--ui-text-faint);
	}
</style>
