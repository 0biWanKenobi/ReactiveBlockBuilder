<script lang="ts">
	import type { Note } from './ElementBlock.svelte';

	type ElementNoteProps = {
		note: Note;
		/** Notes sharing a group form an exclusive accordion: one open at a time. */
		group: string;
	};

	let { note, group }: ElementNoteProps = $props();
</script>

<!-- Native <details name>: tapping toggles, opening one closes the others, no script. -->
<details class="rbb-element-note" name={group}>
	<summary>
		<span class="head">
			<span class="rbb-element-note-title">{note.title}</span>
			<svg
				class="rbb-element-note-chevron"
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
				<path d="M6 9l6 6 6-6" />
			</svg>
		</span>
		<!-- The clamped preview duplicates the content; screen readers get the full text below. -->
		<span class="rbb-element-note-preview" aria-hidden="true">{note.content}</span>
	</summary>
	<p class="rbb-element-note-content">{note.content}</p>
</details>

<style>
	/* Structure only; appearance lives in the theme's Element stylesheet. */
	summary {
		display: block;
		padding: 10px 12px;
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
		margin-bottom: 6px;
	}
	.rbb-element-note-chevron {
		flex: none;
		transition: rotate 160ms ease;
	}
	[open] .rbb-element-note-chevron {
		rotate: 180deg;
	}
	.rbb-element-note-preview {
		display: -webkit-box;
		-webkit-box-orient: vertical;
		line-clamp: 4;
		-webkit-line-clamp: 4;
		overflow: hidden;
		white-space: pre-line;
	}
	[open] .rbb-element-note-preview {
		display: none;
	}
	.rbb-element-note-content {
		margin: 0;
		padding: 0 12px 12px;
		white-space: pre-line;
		overflow-wrap: anywhere;
	}
	[open] .rbb-element-note-content {
		animation: reveal 200ms ease-out;
	}
	@keyframes reveal {
		from {
			opacity: 0;
			translate: 0 -4px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.rbb-element-note-chevron {
			transition: none;
		}
		[open] .rbb-element-note-content {
			animation: none;
		}
	}
</style>
