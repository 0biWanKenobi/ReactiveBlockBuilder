<script lang="ts">
	/* Place it right after the control it describes, inside a positioned parent: it shows
	   while that control is hovered or keyboard-focused, and hides while its popup is open. */
	let { text }: { text: string } = $props();
</script>

<span class="rbb-roll-tip" aria-hidden="true">{text}</span>

<style>
	/* Structure only; appearance lives in the theme's Formula stylesheet. */
	.rbb-roll-tip {
		position: absolute;
		left: 0;
		bottom: calc(100% + 8px);
		z-index: 19;
		white-space: nowrap;
		pointer-events: none;
		opacity: 0;
		transition: opacity 0.12s;
	}
	/* A hint for pointers that hover; touch screens never show it. */
	@media (hover: hover) {
		:global(:hover) + .rbb-roll-tip {
			opacity: 1;
		}
	}
	:global(:focus-visible) + .rbb-roll-tip {
		opacity: 1;
	}
	:global([aria-expanded='true']) + .rbb-roll-tip {
		opacity: 0;
	}
	@media (prefers-reduced-motion: reduce) {
		.rbb-roll-tip {
			transition: none;
		}
	}
</style>
