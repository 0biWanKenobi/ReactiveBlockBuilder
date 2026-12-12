<script lang="ts">
	import type { Property } from '#lib/blocks/ElementBlock/ElementBlock.svelte';
	import SearchField from '#lib/blocks/ElementBlock/SearchField.svelte';
	import DeleteButton from '#lib/components/DeleteButton.svelte';
	import Dialog from '#lib/components/Dialog.svelte';
	import { removeRow } from '#lib/components/transitions';

	type PropertiesEditorProps = {
		open: boolean;
		properties: Property[];
		onadd: (property: Property) => void;
		onremove: (label: string) => void;
	};

	let { open = $bindable(), properties, onadd, onremove }: PropertiesEditorProps = $props();

	const id = $props.id();
	let query = $state('');
	let label = $state('');
	let field = $state('');
	/** Only the row being deleted plays the removal outro, not rows hidden by search. */
	let removedLabel = $state('');

	const visible = $derived(
		properties.filter((p) => p.label.toLowerCase().startsWith(query.trim().toLowerCase()))
	);
	const duplicate = $derived(properties.some((p) => p.label === label.trim()));

	function add(event: SubmitEvent) {
		event.preventDefault();
		if (!label.trim() || !field.trim() || duplicate) return;
		onadd({ label: label.trim(), field: field.trim() });
		label = '';
		field = '';
	}

	function remove(name: string) {
		removedLabel = name;
		onremove(name);
	}
</script>

<Dialog bind:open variant="ui" labelledBy={`${id}-title`} actions={done}>
	{#snippet header()}
		<h2 id={`${id}-title`}>Properties</h2>
		<span class="count">
			{properties.length}
			{properties.length === 1 ? 'property' : 'properties'}
		</span>
	{/snippet}

	<div class="editor">
		<SearchField label="Search property" bind:value={query} />
		<ul class="rows">
			{#each visible as property (property.label)}
				<li class="row" out:removeRow={{ removed: removedLabel === property.label }}>
					<div class="text">
						<strong>{property.label}</strong>
						<span>{property.field}</span>
					</div>
					<DeleteButton
						label={`Remove ${property.label}`}
						onconfirm={() => remove(property.label)}
					/>
				</li>
			{:else}
				<li class="empty">
					{properties.length === 0
						? 'No properties yet.'
						: `No property starts with “${query.trim()}”.`}
				</li>
			{/each}
		</ul>
		<form class="add" onsubmit={add}>
			<label>
				Name
				<input placeholder="e.g. Stealth" bind:value={label} />
			</label>
			<label>
				Field
				<input placeholder="e.g. DEX_MOD" bind:value={field} />
			</label>
			<button class="primary" type="submit" disabled={!label.trim() || !field.trim() || duplicate}>
				+ Add property
			</button>
			{#if duplicate}
				<p class="hint" role="status">A property named “{label.trim()}” already exists.</p>
			{/if}
		</form>
	</div>
</Dialog>

{#snippet done()}
	<button type="button" onclick={() => (open = false)}>Done</button>
{/snippet}

<style>
	h2 {
		margin: 0;
		font-size: 1.05rem;
	}
	.count {
		font-size: 0.75rem;
		color: var(--ui-text-faint);
	}
	/* Fixed height in dvh: the list scrolls, the add form stays in view. */
	.editor {
		display: flex;
		flex-direction: column;
		gap: 12px;
		height: min(60dvh, 34rem);
	}
	.rows {
		flex: 1;
		min-height: 0;
		overflow: hidden auto;
		margin: 0 -8px;
		padding: 0 8px;
		list-style: none;
	}
	.row {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 8px 8px 8px 12px;
		border-radius: var(--ui-radius-m);
	}
	.row:hover {
		background: var(--ui-bg-hover);
	}
	.text {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	.text strong,
	.text span {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.text strong {
		font-size: 0.82rem;
	}
	.text span {
		font-size: 0.75rem;
		color: var(--ui-text-muted);
	}
	.empty {
		padding: 8px 12px;
		font-size: 0.8rem;
		font-style: italic;
		color: var(--ui-text-faint);
	}
	.add {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		align-items: end;
		gap: 10px;
		padding-top: 12px;
		border-top: 1px solid var(--ui-border);
	}
	.add label {
		display: flex;
		flex-direction: column;
		gap: 6px;
		font-size: 0.75rem;
		font-weight: 700;
		color: var(--ui-text-muted);
	}
	.add input {
		min-width: 0;
		font-weight: 400;
	}
	.add button,
	.hint {
		grid-column: 1 / -1;
	}
	.hint {
		margin: 0;
		font-size: 0.75rem;
		color: var(--ui-danger);
	}
</style>
