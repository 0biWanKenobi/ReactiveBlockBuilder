<script lang="ts">
	import type { Note } from './ElementBlock.svelte';

	type ElementNoteProps = {
		note: Note;
		/** Notes sharing a group form an exclusive accordion: one open at a time. */
		group: string;
	};

	let { note, group }: ElementNoteProps = $props();
	let details = $state<HTMLDetailsElement>();
</script>

<!-- Native <details name>: the summary toggles, opening one closes the others. The content
     stays visible while closed (clipped to a preview), so one paragraph grows and shrinks. -->
<details class="rbb-element-note" name={group} bind:this={details}>
	<summary>
		<span class="head">
			<span class="rbb-element-note-title">{note.title}</span>
			<svg inline-src="chevron-down" class="rbb-element-note-chevron" />
		</span>
	</summary>
	<!-- Tapping the clipped preview opens the note too; keyboard users toggle via the summary. -->
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
	<p
		class="rbb-element-note-content"
		onclick={() => {
			if (details && !details.open) details.open = true;
		}}
	>
		{note.content}
	</p>
</details>

<style>
	/* Structure only; appearance lives in the theme's Element stylesheet. */
	details {
		/* The theme's open border (an inset shadow) and background fade instead of snapping. */
		transition:
			box-shadow 200ms ease-out,
			background-color 200ms ease-out;
	}
	summary {
		display: block;
		padding: 10px 12px 6px;
		cursor: pointer;
		list-style: none;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	.head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
	}
	.rbb-element-note-chevron {
		flex: none;
		transition: rotate 160ms ease;
	}
	[open] .rbb-element-note-chevron {
		rotate: 180deg;
	}
	/* Closed notes keep their content rendered; the paragraph below clips it. */
	details::details-content {
		content-visibility: visible;
		padding: 0 12px 12px;
		transition: padding-top 200ms ease-out;
	}
	/* Opening nudges the text a little down, closing eases it back up. */
	details[open]::details-content {
		padding-top: 4px;
	}
	.rbb-element-note-content {
		display: -webkit-box;
		-webkit-box-orient: vertical;
		margin: 0;
		overflow: hidden;
		white-space: pre-line;
		overflow-wrap: anywhere;
		/* Grows and shrinks between the preview and the full text, where supported. */
		interpolate-size: allow-keywords;
		transition: block-size 200ms ease-out;
	}
	details:not([open]) .rbb-element-note-content {
		--preview-lines: 4;
		line-clamp: var(--preview-lines);
		-webkit-line-clamp: var(--preview-lines);
		block-size: calc-size(auto, min(size, var(--preview-lines) * 1lh));
		cursor: pointer;
		/* Clamp only once the height has shrunk: clamping at once would shrink the text
		   first, leaving the closing transition nothing to animate. */
		transition:
			block-size 200ms ease-out,
			line-clamp 0s 200ms allow-discrete,
			-webkit-line-clamp 0s 200ms allow-discrete;
	}
	@media (prefers-reduced-motion: reduce) {
		details,
		details::details-content,
		.rbb-element-note-chevron,
		.rbb-element-note-content {
			transition: none;
		}
	}
</style>
