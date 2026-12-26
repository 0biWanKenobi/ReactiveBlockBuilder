<script lang="ts">
	import AddToggle from '#lib/components/AddToggle.svelte';
	import type { Property } from '../ElementBlock.svelte';
	import ElementProperty from '../ElementProperty.svelte';
	import FieldReadout from '../FieldReadout.svelte';
	import ItemMenu from '../ItemMenu.svelte';
	import SearchField from '../SearchField.svelte';
	import { getState } from '../state.svelte';
	import Form, { type FormMode } from './Form.svelte';
	import PropertyRow from './PropertyRow.svelte';

	type PanelProps = {
		id: string;
		properties: Property[];
		/** Receives the whole new list after an add, edit or removal. */
		onchange: (properties: Property[]) => void;
	};

	let { id, properties, onchange }: PanelProps = $props();

	const block = getState();

	let query = $state('');
	/** Prefix match keeps lists predictable while typing a name. */
	const visible = $derived(
		properties.filter((p) => p.label.toLowerCase().startsWith(query.trim().toLowerCase()))
	);

	let oldLabel = $state('');
	let formOpen = $state(false);
	let formMode = $state<FormMode>('add');
	let formLabel = $state('');
	let formField = $state('');
	/** The property being edited may keep its own name. */
	const others = $derived(
		formMode === 'edit' ? properties.filter((p) => p.label !== oldLabel) : properties
	);

	function onAdd(property: Property) {
		onchange([...properties, property]);
	}

	function onEdit(property: Property) {
		const index = properties.findIndex((p) => p.label == oldLabel);
		if (index < 0) return;
		onchange(properties.toSpliced(index, 1, property));
	}

	function onRemove(label: string) {
		onchange(properties.filter((p) => p.label !== label));
	}

	function showAddForm() {
		formMode = 'add';
		formLabel = formField = '';
		formOpen = true;
	}

	function showEditForm(property: Property) {
		formLabel = oldLabel = property.label;
		formMode = 'edit';
		formField = property.field;
		formOpen = true;
	}
</script>

<div class="editor">
	<div class="toolbar">
		<div class="search"><SearchField label="Search formula" bind:value={query} /></div>
		<AddToggle
			open={formOpen}
			noun="formula"
			controls={`${id}-form`}
			ontoggle={() => (formOpen ? (formOpen = false) : showAddForm())}
		/>
	</div>

	<div class="scroll">
		<ul class={['list', block.mode]}>
			{#each visible as property (property.label)}
				{#if block.mode === 'design'}
					<PropertyRow
						{property}
						onEdit={() => showEditForm(property)}
						onRemove={() => onRemove(property.label)}
					/>
				{:else}
					<li>
						<ElementProperty {property} sheet={block.sheet}>
							<!-- The menu and the roll results never show together: opening one
							     closes the other (a roll click outside light-dismisses the menu). -->
							{#snippet actions({ closeRolls })}
								<ItemMenu
									name={property.label}
									onopen={closeRolls}
									editLabel="Edit formula"
									onEdit={() => showEditForm(property)}
									onRemove={() => onRemove(property.label)}
								>
									{#snippet header()}
										<FieldReadout sheet={block.sheet} field={property.field} />
									{/snippet}
								</ItemMenu>
							{/snippet}
						</ElementProperty>
					</li>
				{/if}
			{:else}
				<li class="rbb-element-empty">
					{properties.length === 0
						? 'No properties yet.'
						: `No property starts with “${query.trim()}”.`}
				</li>
			{/each}
		</ul>
	</div>
	{#if formOpen}
		<Form
			{id}
			properties={others}
			{formMode}
			bind:open={formOpen}
			field={formField}
			label={formLabel}
			{onAdd}
			{onEdit}
		/>
	{/if}
</div>

<style>
	/* Fills the panel; the list scrolls and shrinks while the form is open. */
	.editor {
		flex: 1;
		min-height: 0;
		display: flex;
		flex-direction: column;
		gap: 12px;
	}

	/* Same toolbar as the sidebars' formula, property and note lists. */
	.toolbar {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	.search {
		flex: 1;
		min-width: 0;
	}

	/* Design rows span the panel and sit flush; Play chips keep their own width.
	   ul: outranks the dialog's shared .list rule, which has the same weight otherwise. */
	ul.list.design {
		align-items: stretch;
		gap: 0;
	}
</style>
