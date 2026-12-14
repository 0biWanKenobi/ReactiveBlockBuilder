<script lang="ts">
	import { prefersReducedMotion } from 'svelte/motion';
	import { fade, slide } from 'svelte/transition';
	import FormulaRow from '#lib/components/FormulaRow.svelte';
	import { sheet } from '#lib/editor/editor.svelte';
	import FormulaDialog from '../formulaDialog.svelte';

	type FormulaProps = {
		fieldId: string;
		onFieldChange: (value: string) => void;
		label: string;
		showLabel: boolean;
		editAttribute: (attribute: string, value: string | boolean) => void;
	};

	let { fieldId, onFieldChange, label, showLabel, editAttribute }: FormulaProps = $props();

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
		aria-label="Selected formula field"
		value={fieldId}
		oninput={(event) => onFieldChange(event.currentTarget.value)}
	/>
</label>

<div class="property">
	<span>Label</span>
	<div class={['label-input', { off: !showLabel }]}>
		<input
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
			<svg
				aria-hidden="true"
				width="16"
				height="16"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
				stroke-linejoin="round"
			>
				{#if showLabel}
					<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
					<circle cx="12" cy="12" r="3" />
				{:else}
					<path d="M3 3l18 18" />
					<path d="M10.6 5.1A10.4 10.4 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.1" />
					<path d="M6.6 6.6A17.3 17.3 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6" />
					<path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
				{/if}
			</svg>
		</button>
	</div>
	<!-- TODO(Obsidian): once the app runs inside Obsidian, this inline feedback must
	     become an Obsidian toast (`new Notice(...)`) instead. -->
	{#if noticeVisible}
		<div transition:slide={{ duration }}>
			<p class="notice" role="status" transition:fade={{ duration }}>{notice}</p>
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
	.notice {
		margin: 0;
		font-size: 0.72rem;
		line-height: 1.4;
		color: var(--ui-text-faint);
	}
</style>
