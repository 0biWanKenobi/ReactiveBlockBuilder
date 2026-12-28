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
		border: 1px solid transparent;
		border-radius: 999px;
		background-color: var(--ui-bg-sunken);
		color: var(--ui-text-muted);
		cursor: pointer;
		user-select: none;

		&:has(:checked) {
			border-color: var(--ui-border);
			background-color: var(--ui-accent);
			color: var(--ui-text-on-accent);
			font-weight: 700;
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
