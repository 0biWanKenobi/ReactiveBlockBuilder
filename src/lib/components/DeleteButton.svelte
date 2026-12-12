<script lang="ts">
	type DeleteButtonProps = {
		/** Accessible action name, e.g. "Remove DEX". */
		label: string;
		onconfirm: () => void;
	};

	let { label, onconfirm }: DeleteButtonProps = $props();

	/** First click arms (turns red), the second confirms; leaving the button disarms. */
	let armed = $state(false);
</script>

<button
	type="button"
	class={['delete', { armed }]}
	aria-label={armed ? `Confirm: ${label}` : label}
	title={armed ? 'Click again to remove' : 'Remove'}
	onclick={() => (armed ? onconfirm() : (armed = true))}
	onblur={() => (armed = false)}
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
		<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
	</svg>
</button>

<style>
	.delete {
		display: grid;
		place-items: center;
		width: 32px;
		height: 32px;
		padding: 0;
		border: 0;
		border-radius: 6px;
		background: transparent;
		color: var(--ui-text-faint);
		cursor: pointer;
	}
	/* Hover only thickens the icon: red is reserved for the armed state. */
	.delete:hover {
		color: var(--ui-text);
	}
	svg {
		transition: stroke-width 120ms ease;
	}
	.delete:hover svg {
		stroke-width: 2.8;
	}
	.armed,
	.armed:hover {
		background: var(--ui-danger-bg);
		color: var(--ui-danger);
		box-shadow: inset 0 0 0 1px var(--ui-danger-border);
	}
	@media (prefers-reduced-motion: reduce) {
		svg {
			transition: none;
		}
	}
</style>
