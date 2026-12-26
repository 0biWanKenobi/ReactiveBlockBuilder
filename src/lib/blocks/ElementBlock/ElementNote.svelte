<script lang="ts">
	import type { Snippet } from 'svelte';
	import { removeRow } from '#lib/components/transitions';
	import type { Note } from './ElementBlock.svelte';

	type ElementNoteProps = {
		note: Note;
		/** The list keeps one note open at a time. */
		open: boolean;
		/** Its text is loaded in the edit form. */
		editing?: boolean;
		/** Plays the removal outro; notes hidden by search just disappear. */
		removed?: boolean;
		ontoggle: () => void;
		/** Controls between the title and the chevron: edit and remove, or their menu. */
		actions?: Snippet;
	};

	let {
		note,
		open,
		editing = false,
		removed = false,
		ontoggle,
		actions
	}: ElementNoteProps = $props();

	const id = $props.id();
</script>

<!-- The whole note toggles. The title button carries the state for keyboards and screen
     readers; a click anywhere else on the note, outside its controls, does the same. -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<li
	class={['rbb-element-note', { open, editing }]}
	out:removeRow={{ removed }}
	onclick={(event) => {
		if (!(event.target as Element).closest('button, [popover]')) ontoggle();
	}}
>
	<div class="head">
		<button
			type="button"
			class="rbb-element-note-title"
			aria-expanded={open}
			aria-controls={`${id}-content`}
			onclick={ontoggle}
		>
			{note.title}
		</button>
		{@render actions?.()}
		<svg inline-src="chevron-down" class="rbb-element-note-chevron" />
	</div>
	<!-- Closed, the content stays rendered and is clipped to a preview, so one paragraph
	     grows and shrinks. -->
	<p id={`${id}-content`} class="rbb-element-note-content">{note.content}</p>
</li>

<style>
	/* Structure only; appearance lives in the theme's Element stylesheet. */
	.rbb-element-note {
		cursor: pointer;
		/* The theme's open border (an inset shadow) and background fade instead of snapping. */
		transition:
			box-shadow 200ms ease-out,
			background-color 200ms ease-out;
	}
	/* Being edited outranks the theme's hover and open looks: the form below holds this note. */
	:global(.rbb-dialog) .rbb-element-note.editing {
		background: var(--ui-bg-hover);
		box-shadow: inset 0 0 0 1px var(--ui-border-control);
	}
	.head {
		display: flex;
		align-items: center;
		gap: 2px;
		padding: 6px 6px 2px 12px;
	}
	.rbb-element-note-title {
		display: block; /* a host may make buttons flex, which centers the text */
		flex: 1;
		min-width: 0;
		padding: 4px 0;
		border: 0;
		background: transparent;
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: pointer;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.rbb-element-note-chevron {
		flex: none;
		margin: 0 6px 0 4px;
		transition: rotate 160ms ease;
	}
	.open .rbb-element-note-chevron {
		rotate: 180deg;
	}
	.rbb-element-note-content {
		display: -webkit-box;
		-webkit-box-orient: vertical;
		margin: 0 12px 12px;
		overflow: hidden;
		white-space: pre-line;
		overflow-wrap: anywhere;
		/* Grows and shrinks between the preview and the full text, where supported. */
		interpolate-size: allow-keywords;
		transition:
			block-size 200ms ease-out,
			margin-top 200ms ease-out;
	}
	/* Opening nudges the text a little down, closing eases it back up. */
	.open .rbb-element-note-content {
		margin-top: 4px;
	}
	/* The bottom spacing is a margin, outside the clip, so no part of a fifth line shows. */
	.rbb-element-note:not(.open) .rbb-element-note-content {
		--preview-lines: 4;
		line-clamp: var(--preview-lines);
		-webkit-line-clamp: var(--preview-lines);
		block-size: calc-size(auto, min(size, var(--preview-lines) * 1lh));
		/* Clamp only once the height has shrunk: clamping at once would shrink the text
		   first, leaving the closing transition nothing to animate. */
		transition:
			block-size 200ms ease-out,
			margin-top 200ms ease-out,
			line-clamp 0s 200ms allow-discrete,
			-webkit-line-clamp 0s 200ms allow-discrete;
	}
	@media (prefers-reduced-motion: reduce) {
		.rbb-element-note,
		.rbb-element-note-chevron,
		.rbb-element-note-content {
			transition: none;
		}
	}
</style>
