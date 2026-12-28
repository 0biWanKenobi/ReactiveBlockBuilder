<script lang="ts">
	import type { FormulaStatus } from '../types';

	type ValueInputProps = {
		formula: string;
		status: FormulaStatus;
		problem: string;
		check: () => boolean;
	};

	let { formula = $bindable(), status = $bindable(), problem, check }: ValueInputProps = $props();
	const id = $props.id();

	const formulaMessage = $derived(
		status === 'error'
			? problem
			: status === 'confirmed'
				? 'Formula confirmed.'
				: 'Not checked yet. Press ✔ to check it now; Save also checks it first.'
	);
</script>

<div class={['formula', status]}>
	<input
		type="text"
		name="Formula value"
		aria-label="Formula"
		placeholder="FORMULA.."
		spellcheck="false"
		class="mono"
		aria-invalid={status === 'error'}
		aria-describedby={`${id}-formula-message`}
		bind:value={
			() => formula,
			(value) => {
				formula = value;
				status = 'dirty';
			}
		}
	/>
	<button
		type="button"
		class="confirm"
		aria-label="Check and confirm formula"
		title="Check and confirm formula"
		onclick={check}
	>
		<svg inline-src="check" />
	</button>
</div>
<p id={`${id}-formula-message`} class={['field-message', status]} role="status">
	{formulaMessage}
</p>

<style>
	.mono {
		font:
			0.8rem ui-monospace,
			'Cascadia Code',
			Consolas,
			monospace;
	}
	/* The formula and its ✔ read as one control; the ring wraps both. */
	.formula {
		display: flex;
		overflow: hidden;
		border: 1px solid var(--ui-border-control);
		border-radius: var(--ui-radius-m);
		background: var(--ui-bg-panel);
	}
	.formula:focus-within {
		outline: 2px solid var(--ui-focus);
		outline-offset: 2px;
	}
	.formula.dirty {
		border-color: var(--ui-highlight);
	}
	.formula.error {
		border-color: var(--ui-danger);
	}
	.formula input {
		flex: 1;
		min-width: 0;
		border: 0;
		border-radius: 0;
		background: transparent;
	}
	.formula input:focus-visible,
	.formula .confirm:focus-visible {
		outline: none;
	}
	.confirm {
		display: grid;
		place-items: center;
		flex: none;
		width: 40px;
		padding: 0;
		border: 0;
		border-left: 1px solid var(--ui-border-control);
		border-radius: 0;
		color: var(--ui-text);
	}
	.dirty .confirm {
		background: var(--ui-accent);
	}
	.confirmed .confirm {
		color: var(--ui-text-accent);
	}
	.field-message {
		margin: 0;
		font-size: var(--ui-font-size-s);
		color: var(--ui-text-faint);
	}
	.field-message.confirmed {
		color: var(--ui-text-accent);
	}
	.field-message.error {
		color: var(--ui-danger);
	}
</style>
