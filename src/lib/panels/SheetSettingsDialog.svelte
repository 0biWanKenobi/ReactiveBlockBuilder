<script lang="ts">
	import './panels.css';
	import Dialog from '#lib/components/Dialog.svelte';
	import Dropdown from '#lib/components/Dropdown.svelte';
	import { getSheet } from '#lib/editor/editor.svelte';
	import { getSheetSettings, type SheetRounding } from '#lib/formula/settings';

	/** Changes apply at once; the host only opens the dialog and stores the settings. */
	let { onclose }: { onclose: () => void } = $props();

	const id = $props.id();
	const settings = getSheetSettings(getSheet());

	const roundings = [
		{ label: 'Down', value: 'down' },
		{ label: 'Up', value: 'up' },
		{ label: 'Keep decimals', value: 'none' }
	] as const satisfies readonly { label: string; value: SheetRounding }[];
</script>

<Dialog
	variant="ui"
	labelledBy={`${id}-title`}
	bind:open={() => true, (open) => !open && onclose()}
>
	{#snippet header()}
		<h2 id={`${id}-title`}>Sheet settings</h2>
	{/snippet}

	<div class="row">
		<span class="label">Round results</span>
		<Dropdown label="Round results" fullWidth options={roundings} bind:value={settings.rounding} />
		<p class="hint">
			Applies to every formula. Use <code>floor()</code> or <code>ceil()</code> in a formula to round
			it differently.
		</p>
	</div>

	{#snippet actions()}
		<button class="primary" type="button" onclick={onclose}>Done</button>
	{/snippet}
</Dialog>

<style>
	h2 {
		margin: 0;
		font-size: 1.05rem;
	}
	.row {
		display: grid;
		grid-template-columns: max-content minmax(0, 1fr);
		align-items: center;
		gap: 6px 14px;
	}
	.label {
		font-size: var(--ui-font-size-s);
		font-weight: 700;
		color: var(--ui-text-muted);
	}
	.hint {
		grid-column: 1 / -1;
		margin: 0;
		font-size: var(--ui-font-size-s);
		color: var(--ui-text-muted);
	}
</style>
