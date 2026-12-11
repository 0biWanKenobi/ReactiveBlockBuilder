<script lang="ts">
	type PillProps = {
		label: string;
		selected?: boolean;
		onchange?: (selected: boolean) => void;
	};

	let { label, selected = $bindable(false), onchange }: PillProps = $props();
</script>

<label class="pill">
	<input type="radio" checked={selected} onchange={() => onchange?.(selected)} />
	{label}
</label>

<style>
	.pill {
		display: inline-block;
		padding: 4px 8px;
		border-radius: 999px;
		background-color: var(--ui-accent);
		color: var(--ui-text-accent);
		cursor: pointer;
		user-select: none;

		&:has(:checked) {
			color: var(--ui-text);
			font-weight: 700;
			border: 1px solid var(--ui-border);
		}

		&:has(:focus-visible) {
			outline: 2px solid var(--ui-focus);
			outline-offset: 2px;
		}
	}

	/* visually hidden but still focusable */
	input {
		position: absolute;
		opacity: 0;
		width: 1px;
		height: 1px;
		margin: 0;
		pointer-events: none;
	}
</style>
