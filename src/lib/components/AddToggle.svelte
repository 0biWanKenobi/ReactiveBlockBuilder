<script lang="ts">
	type AddToggleProps = {
		/** Whether the form it controls is shown. */
		open: boolean;
		/** What it adds, e.g. "property": names the button "New property". */
		noun: string;
		/** id of the form, for aria-controls. */
		controls: string;
		ontoggle: () => void;
	};

	let { open, noun, controls, ontoggle }: AddToggleProps = $props();
</script>

<!-- A plus that turns into a cross (CSS rotation) while its form is open. -->
<button
	type="button"
	class={['add-toggle', { open }]}
	aria-expanded={open}
	aria-controls={controls}
	aria-label={open ? `Close new ${noun} form` : `New ${noun}`}
	title={open ? 'Close form' : `New ${noun}`}
	onclick={ontoggle}
>
	<svg
		aria-hidden="true"
		width="18"
		height="18"
		viewBox="0 0 24 24"
		fill="none"
		stroke="currentColor"
		stroke-width="2.2"
		stroke-linecap="round"
	>
		<path d="M12 5v14M5 12h14" />
	</svg>
</button>

<style>
	.add-toggle {
		flex: none;
		display: grid;
		place-items: center;
		width: 40px;
		height: 40px;
		padding: 0;
		background: var(--ui-accent);
		color: var(--ui-text);
	}
	svg {
		transition: rotate 200ms ease;
	}
	.open svg {
		rotate: 45deg;
	}
	@media (prefers-reduced-motion: reduce) {
		svg {
			transition: none;
		}
	}
</style>
