<script lang="ts">
	import type { Sheet } from '#lib';

	type FormulasProps = {
		sheet: Sheet;
		newFieldName: string;
		newFieldExpression: string;
		fieldError?: string;
		onAddField: () => void;
	};

	let {
		sheet,
		newFieldName = $bindable(),
		newFieldExpression = $bindable(),
		fieldError,
		onAddField
	}: FormulasProps = $props();
</script>

<div class="formula-scroll">
	<p class="muted">Modify STR to watch STR_MOD, ATTACK and the stat blocks update.</p>
	<div class="field-list">
		{#each Object.keys(sheet) as id (id)}
			<label class="field-row">
				<span>{id}</span>
				<input aria-label={`Formula for ${id}`} spellcheck="false" bind:value={sheet[id].formula} />
			</label>
		{/each}
	</div>
</div>
<form
	class="new-field"
	onsubmit={(event) => {
		event.preventDefault();
		onAddField();
	}}
>
	<input aria-label="New field identifier" placeholder="NAME" bind:value={newFieldName} />
	<input aria-label="New field formula" placeholder="Formula" bind:value={newFieldExpression} />
	<button class="primary" type="submit">+ Add Formula</button>
	{#if fieldError}<p class="error">{fieldError}</p>{/if}
</form>

<style>
	.formula-scroll {
		flex: 1;
		min-height: 0;
		margin: 0 -16px;
		padding: 0 16px 16px;
		overflow-y: auto;

		.muted {
			margin-top: 0;
		}
	}

	.field-list {
		display: flex;
		flex-direction: column;
		gap: 8px;
	}

	.field-row {
		display: grid;
		gap: 4px;

		span {
			color: var(--ui-text-muted);
			font:
				700 0.67rem ui-monospace,
				monospace;
		}
	}

	.new-field {
		display: grid;
		gap: 8px;
		margin: 0 -16px;
		padding: 14px 16px 18px;
		border-top: 1px solid var(--ui-border);
	}

	.error {
		margin: 0;
		color: var(--ui-danger);
		font-size: 0.73rem;
	}

	.field-row input,
	.new-field input {
		font:
			0.73rem ui-monospace,
			monospace;
	}
</style>
