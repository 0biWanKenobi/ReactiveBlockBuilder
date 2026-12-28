<script lang="ts">
	import { slide } from 'svelte/transition';

	import { prefersReducedMotion } from 'svelte/motion';
	import type { Property } from '../ElementBlock.svelte';

	type FormProps = {
		id: string;
		open: boolean;
		formMode: FormMode;
		label: string;
		field: string;
		properties: Property[];

		onAdd: (property: Property) => void;
		onEdit: (property: Property) => void;
	};

	export type FormMode = 'add' | 'edit';

	let {
		id,
		open = $bindable(),
		label = $bindable(),
		field = $bindable(),
		formMode,
		properties,
		onAdd,
		onEdit
	}: FormProps = $props();
	const duration = $derived(prefersReducedMotion.current ? 0 : 200);
	const duplicate = $derived(properties.some((p) => p.label === label.trim()));

	function closeForm() {
		open = false;
		label = '';
		field = '';
	}

	function add(event: SubmitEvent) {
		event.preventDefault();
		if (!label.trim() || !field.trim() || duplicate) return;
		onAdd({ label: label.trim(), field: field.trim() });
		closeForm();
	}

	function edit(e: SubmitEvent) {
		e.preventDefault();
		onEdit({ label: label.trim(), field: field.trim() });
		closeForm();
	}
</script>

<form
	id={`${id}-form`}
	class="add"
	onsubmit={(e) => (formMode == 'add' ? add(e) : edit(e))}
	transition:slide={{ duration }}
>
	<label>
		Name
		<input type="text" placeholder="e.g. Stealth" bind:value={label} />
	</label>
	<label>
		Field
		<input type="text" placeholder="e.g. DEX_MOD" bind:value={field} />
	</label>
	{#if duplicate}
		<p class="hint" role="status">A property named “{label.trim()}” already exists.</p>
	{/if}
	<div class="form-actions">
		<button type="button" onclick={closeForm}>Cancel</button>
		<button class="primary" type="submit" disabled={!label.trim() || !field.trim() || duplicate}>
			{formMode == 'add' ? 'Add ' : 'Save '}Property
		</button>
	</div>
</form>

<style>
	.add {
		flex: none;
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		align-items: end;
		gap: 10px;
		/* A recessed tray: --ui-bg can match the dialog behind it, so it needs the sunken tone. */
		margin-top: 12px;
		padding: 16px;
		border: 1px solid var(--ui-border-control);
		border-radius: var(--ui-radius-l);
		background: var(--ui-bg-sunken);
	}
	.add label {
		display: flex;
		flex-direction: column;
		gap: 6px;
		font-size: var(--ui-font-size-s);
		font-weight: 700;
		color: var(--ui-text-muted);
	}
	.add input {
		min-width: 0;
		font-weight: 400;
	}
	.form-actions,
	.hint {
		grid-column: 1 / -1;
	}
	.form-actions {
		display: flex;
		justify-content: flex-end;
		gap: 10px;
	}
	.hint {
		margin: 0;
		font-size: var(--ui-font-size-s);
		color: var(--ui-danger);
	}
</style>
