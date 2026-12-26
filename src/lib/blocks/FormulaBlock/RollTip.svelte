<script lang="ts">
	/* Place it right after the control it describes, inside a parent that sets
	   `anchor-name` and `anchor-scope` to --rbb-roll-tip: it shows while that control is
	   hovered or keyboard-focused, and hides while its popup is open. */
	let { text }: { text: string } = $props();
</script>

<span class="rbb-roll-tip" aria-hidden="true">{text}</span>

<style>
	/* Structure only; appearance lives in the theme's Formula stylesheet. */
	/* Fixed, and gone while hidden: it must never widen the sheet's scroll area. It
	   extends towards the start, as rolled values usually sit at the end of their row. */
	.rbb-roll-tip {
		position: fixed;
		position-anchor: --rbb-roll-tip;
		position-area: block-start span-inline-start;
		position-try-fallbacks:
			flip-inline,
			flip-block,
			flip-block flip-inline;
		margin-block: 8px;
		z-index: 19;
		white-space: nowrap;
		pointer-events: none;
		display: none;
		opacity: 0;
		transition:
			opacity 0.12s,
			display 0.12s allow-discrete;
	}
	/* A hint for pointers that hover; touch screens never show it. */
	@media (hover: hover) {
		:global(:hover) + .rbb-roll-tip {
			display: block;
			opacity: 1;
		}
	}
	:global(:focus-visible) + .rbb-roll-tip {
		display: block;
		opacity: 1;
	}
	@starting-style {
		:global(:hover) + .rbb-roll-tip,
		:global(:focus-visible) + .rbb-roll-tip {
			opacity: 0;
		}
	}
	:global([aria-expanded='true']) + .rbb-roll-tip {
		display: none;
		opacity: 0;
	}
	@media (prefers-reduced-motion: reduce) {
		.rbb-roll-tip {
			transition: none;
		}
	}
</style>
